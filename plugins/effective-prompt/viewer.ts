/** Select captured system instructions or obtain an on-demand preview. */
import { formatInstructions } from './format.ts';

export interface ViewerClient {
  /** Reads the last system instructions captured for a session at the specified location. */
  get(input: { sessionID: string }, options: { location: unknown }): Promise<{ found: boolean; text: string }>;
}

export interface ContextClient {
  /** Reads the experimental context index, including system and tool text. */
  contextRaw(input: { sessionID: string; includePrompt: boolean }): Promise<
    { data: { parts: Array<{ slot: string; text?: string }> } }
    | { parts: Array<{ slot: string; text?: string }> }
  >;
}

/**
 * Returns the last captured system instructions, or a labeled preview if none was captured.
 * @param viewer RPC client for captured instructions.
 * @param context Client for OpenCode's experimental raw-context API.
 * @param sessionID The session to inspect.
 * @param location The session location used to select the RPC instance.
 * @returns Display title and formatted instruction text; API errors propagate to the caller.
 */
export async function readPrompt(
  viewer: ViewerClient,
  context: ContextClient,
  sessionID: string,
  location: unknown,
): Promise<{ title: string; text: string }> {
  const result = await viewer.get({ sessionID }, { location });
  if (result.found) return { title: 'Latest captured system instructions', text: result.text };

  // The experimental index also returns tool text; retain only system slices.
  const preview = await context.contextRaw({ sessionID, includePrompt: true });
  const data = 'data' in preview ? preview.data : preview;
  return {
    title: 'System instructions preview (not a capture)',
    text: formatInstructions(data.parts
      .filter((part) => part.slot === 'system' && typeof part.text === 'string')
      .map((part) => part.text as string)),
  };
}
