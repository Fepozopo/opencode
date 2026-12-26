/** TUI command for inspecting captured system instructions or an on-demand preview. */
import { Plugin } from '@opencode/plugin/tui';
import { EffectivePrompt } from './rpc.ts';
import { readPrompt, type ContextClient, type ViewerClient } from './viewer.ts';

export default Plugin.define({
  id: 'effective-prompt.tui',
  setup(context) {
    const viewer = context.client.rpc(EffectivePrompt);

    context.keymap.layer(() => ({
      mode: 'global',
      commands: [{
        id: 'effective-prompt.show',
        title: 'Show effective prompt',
        description: 'Inspect system instructions from the latest request or a preview',
        palette: true,
        slash: { name: 'effective-prompt' },
        async run() {
          const route = context.ui.router.current();
          if (route.type !== 'session') {
            context.ui.toast.show({ message: 'Open a session first.', variant: 'warning' });
            return;
          }

          try {
            // RPC and the experimental raw-context API do not submit a model request.
            const location = context.data.session.get(route.sessionID)?.location ?? context.location;
            // The pinned SDK predates contextRaw; the running V2 client supplies it.
            const client = context.client as unknown as { experimental: { session: ContextClient } };
            const result = await readPrompt(viewer as ViewerClient, client.experimental.session, route.sessionID, location);

            context.ui.dialog.show(() => (
              <box flexDirection="column" height="90%">
                <text>{result.title} — scroll to inspect, Esc to close</text>
                <scrollbox focused flexGrow={1}>
                  <text wrapMode="word">{result.text}</text>
                </scrollbox>
              </box>
            ));
            context.ui.dialog.set({ size: 'xlarge', centered: true });
          } catch (error) {
            context.ui.toast.show({
              message: `Could not read the effective prompt: ${String(error)}`,
              variant: 'error',
            });
          }
        },
      }],
    }));
  },
});
