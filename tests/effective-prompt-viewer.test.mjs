/** Tests selection between an actual capture and an on-demand preview. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPrompt } from '../plugins/effective-prompt/viewer.ts';

test('uses the captured request for the specified session and location', async () => {
  const location = { directory: '/project' };
  const viewer = {
    async get(input, options) {
      assert.deepEqual(input, { sessionID: 'ses_one' });
      assert.deepEqual(options, { location });
      return { found: true, text: '{"system":"captured"}' };
    },
  };
  const context = { async contextRaw() { assert.fail('preview must not be requested'); } };
  assert.deepEqual(await readPrompt(viewer, context, 'ses_one', location), {
    title: 'Latest assembled request', text: '{"system":"captured"}',
  });
});

test('requests and labels a preview when no capture exists', async () => {
  const viewer = { async get() { return { found: false, text: '' }; } };
  const context = {
    async contextRaw(input) {
      assert.deepEqual(input, { sessionID: 'ses_new', includePrompt: true });
      return { source: 'estimated', parts: [{ slot: 'system', text: 'instructions' }] };
    },
  };
  const result = await readPrompt(viewer, context, 'ses_new', { directory: '/project' });
  assert.match(result.title, /preview.*not a captured request/i);
  assert.deepEqual(JSON.parse(result.text), {
    source: 'estimated', parts: [{ slot: 'system', text: 'instructions' }],
  });
});

test('propagates preview failures rather than displaying an empty prompt', async () => {
  const viewer = { async get() { return { found: false, text: '' }; } };
  const error = new Error('context unavailable');
  const context = { async contextRaw() { throw error; } };
  await assert.rejects(readPrompt(viewer, context, 'ses_new', undefined), (actual) => actual === error);
});
