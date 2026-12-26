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
  assert.deepEqual(JSON.parse((await get({ sessionID: 'one' })).text), { system: ['original'] });
  event.system[0].text = 'later mutation';
  assert.equal(JSON.parse((await get({ sessionID: 'one' })).text).system[0], 'original');
  hook(request('two', 'other'));
  hook(request('one', 'new request'));
  assert.equal(JSON.parse((await get({ sessionID: 'one' })).text).system[0], 'new request');
  assert.equal(JSON.parse((await get({ sessionID: 'two' })).text).system[0], 'other');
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

test('an unserializable system prompt does not block the model call or expose a stale snapshot', async () => {
  const { hook, get } = await setup();
  const event = request('one', 'first');
  hook(event);
  event.system[0].text = 1n;
  assert.doesNotThrow(() => hook(event));
  assert.deepEqual(await get({ sessionID: 'one' }), { found: false, text: '' });
});
