# opencode

This repository contains my configuration for the OpenCode coding agent.

## OpenCode V2

This is the global configuration at `~/.config/opencode`, migrated to native V2.
Use OpenCode V2, not V1, with these files.

- `opencode.jsonc`: models, updates, ordered permissions, and MCP servers.
- `cli.json`: terminal preferences; V2 no longer reads `tui.json`.
- `agents/`, `commands/`, and `skills/`: globally discovered definitions.
- `plugins/cbm-augment.ts`: the locally maintained V2 codebase-memory plugin.
- `plugins/effective-prompt/`: an in-memory viewer for assembled model requests.
- `AGENTS.md`: shared instructions, unchanged by migration.

Install the pinned plugin dependency with `npm ci`. Run its isolated regression
tests with `npm test` using Node.js 22.18 or newer.

In a TUI session, run `/effective-prompt` to inspect the latest captured
agent-loop request. Before a request is captured, it shows a preview from
OpenCode's experimental context API without sending a message. The preview
includes system and tool text, but only references to message bodies; it is not
necessarily the exact next request. Captures include system instructions,
messages, tools, and request overrides. Either view can contain sensitive
information. The plugin retains only the latest snapshot for up to five
sessions in server memory, and clears them on plugin reload. Later plugin hooks
and provider-specific conversion may change the final request.

The MCP executable remains `/Users/fepozopo/.local/bin/codebase-memory-mcp`.
The plugin adds graph routing before model requests (including after compaction),
search hints after grep/glob, and coverage notes after reads. Its generator markers
were removed deliberately to retain this V2 port across codebase-memory updates.
The graph agents permit Code Mode, whose nested MCP calls retain their read-only
allowlists; MCP mutations, shell commands, and further delegation remain denied.

`compaction.prune` was removed because V2 ignores it. Automatic compaction remains
enabled. The existing `cli.json` preferences were preserved, and `tui.json` remains
only as a V1 reference. `service.json` is machine-local and was not modified.

The `commit-message` command still selects `openai/gpt-5.4-mini`. This model was
not listed by the configured provider during migration verification; the selection
was left unchanged rather than silently substituting a different model.

Verify without generating model output:

```sh
opencode debug config
opencode debug agents
opencode api plugin.list --param 'location[directory]=/Users/fepozopo/.config/opencode'
opencode api mcp.list --param 'location[directory]=/Users/fepozopo/.config/opencode'
```

V2 watches these configuration directories and reloads changes automatically.
If an unwatched dependency update is not picked up, run `opencode service restart`
when no other work is active.

Migration reference: <https://opencode.ai/v2/docs/migrate-v1/>.
