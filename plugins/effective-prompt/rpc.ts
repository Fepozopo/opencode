/** RPC contract for reading the latest in-memory model-request snapshot. */
import { Rpc } from '@opencode/plugin/rpc';

export const EffectivePrompt = Rpc.define({
  id: 'effective-prompt',
  methods: {
    get: {
      input: {
        type: 'object',
        properties: { sessionID: { type: 'string' } },
        required: ['sessionID'],
        additionalProperties: false,
      },
      output: {
        type: 'object',
        properties: { found: { type: 'boolean' }, text: { type: 'string' } },
        required: ['found', 'text'],
        additionalProperties: false,
      },
    },
  },
  events: {},
});
