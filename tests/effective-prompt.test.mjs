/** Tests the public request hook and session-scoped RPC boundary. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import plugin from '../plugins/effective-prompt/index.ts';

/** Register the plugin against in-memory hook and RPC fakes. */
async function setup() {
  let hook;
  let get;
  await plugin.setup({
    session: { async hook(_name, callback) { hook = callback; } },
    rpc: { async register(_contract, handlers) { get = handlers.get; } },
  });
  return { hook, get };
}

/** Build a minimal request with independently identifiable context. */
function request(sessionID, text) {
  return {
    sessionID, agent: 'build', model: { providerID: 'example', id: 'model' },
    system: [{ type: 'text', text }], messages: [], tools: {}, options: {},
  };
}

test('captures each session without mutating the request and replaces its previous snapshot', async () => {
  const { hook, get } = await setup();
  const event = request('one', 'original');
  event.messages = [{ role: 'user', content: 'private conversation' }];
  event.tools = { secret: { description: 'private tool' } };
  event.options = { secret: 'private option' };
  event.system[0].metadata = { private: 'excluded metadata' };
  const original = structuredClone(event);
  hook(event);
  assert.deepEqual(event, original);
  assert.equal((await get({ sessionID: 'one' })).text, 'original');
  event.system[0].text = 'later mutation';
  assert.equal((await get({ sessionID: 'one' })).text, 'original');
  hook(request('two', 'other'));
  hook(request('one', 'new request'));
  assert.equal((await get({ sessionID: 'one' })).text, 'new request');
  assert.equal((await get({ sessionID: 'two' })).text, 'other');
  assert.deepEqual(await get({ sessionID: 'missing' }), { found: false, text: '' });
});

test('evicts the least recently captured session after five sessions', async () => {
  const { hook, get } = await setup();
  for (const id of ['one', 'two', 'three', 'four', 'five']) hook(request(id, id));
  hook(request('one', 'refreshed'));
  hook(request('six', 'six'));
  assert.equal((await get({ sessionID: 'two' })).found, false);
  assert.equal((await get({ sessionID: 'one' })).found, true);
  assert.equal((await get({ sessionID: 'six' })).found, true);
});

test('displays captured instruction sections with their line breaks intact', async () => {
  const { hook, get } = await setup();
  const event = request('one', 'first line\nsecond line');
  event.system.push({ type: 'text', text: 'another section' });
  hook(event);
  assert.equal((await get({ sessionID: 'one' })).text,
    'first line\nsecond line\n\n──────────\n\nanother section');
});

test('an invalid system prompt does not block the model call or expose a stale snapshot', async () => {
  const { hook, get } = await setup();
  const event = request('one', 'first');
  hook(event);
  event.system = null;
  assert.doesNotThrow(() => hook(event));
  assert.deepEqual(await get({ sessionID: 'one' }), { found: false, text: '' });
});
