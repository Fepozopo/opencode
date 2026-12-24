/** Capture the most recent assembled agent-loop request for the TUI viewer. */
import { Plugin } from '@opencode/plugin';
import { EffectivePrompt } from './rpc.ts';

// Bound the number of sessions retained; snapshots disappear on plugin reload.
const MAX_SESSIONS = 5;

export default Plugin.define({
  id: 'effective-prompt',
  async setup(ctx) {
    const snapshots = new Map<string, string>();

    await ctx.session.hook('context', (event) => {
      try {
        // Serialize immediately: subsequent hooks may mutate the same event.
        const text = JSON.stringify({
          sessionID: event.sessionID,
          agent: event.agent,
          model: event.model,
          system: event.system,
          messages: event.messages,
          tools: event.tools,
          options: event.options,
        }, null, 2);
        snapshots.delete(event.sessionID);
        snapshots.set(event.sessionID, text);
        if (snapshots.size > MAX_SESSIONS) snapshots.delete(snapshots.keys().next().value!);
      } catch {
        // Inspection must never prevent the actual model request from proceeding.
        snapshots.delete(event.sessionID);
      }
    });

    await ctx.rpc.register(EffectivePrompt, {
      get: async (input) => {
        const { sessionID } = input as { sessionID: string };
        const text = snapshots.get(sessionID);
        return { found: text !== undefined, text: text ?? '' };
      },
    });
  },
});
