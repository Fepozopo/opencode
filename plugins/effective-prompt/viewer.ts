/** Select a captured request or obtain an on-demand session-context preview. */
export interface ViewerClient {
  /** Reads the last request captured for a session at the specified location. */
  get(input: { sessionID: string }, options: { location: unknown }): Promise<{ found: boolean; text: string }>;
}

export interface ContextClient {
  /** Reads the experimental context index, including system and tool text. */
  contextRaw(input: { sessionID: string; includePrompt: boolean }): Promise<unknown>;
}

/**
 * Returns the last captured request, or a labeled preview if none was captured.
 * @param viewer RPC client for captured requests.
 * @param context Client for OpenCode's experimental raw-context API.
 * @param sessionID The session to inspect.
 * @param location The session location used to select the RPC instance.
 * @returns Display title and JSON text; API errors propagate to the caller.
 */
export async function readPrompt(
  viewer: ViewerClient,
  context: ContextClient,
  sessionID: string,
  location: unknown,
): Promise<{ title: string; text: string }> {
  const result = await viewer.get({ sessionID }, { location });
  if (result.found) return { title: 'Latest assembled request', text: result.text };

  // The raw index includes system and tool text but only references message bodies.
  const preview = await context.contextRaw({ sessionID, includePrompt: true });
  return {
    title: 'Context preview (not a captured request; message bodies excluded)',
    text: JSON.stringify(preview, null, 2),
  };
}
