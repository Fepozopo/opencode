/** Format system instruction sections as readable text without changing their contents.
 * @param sections Instruction text in model-request order.
 * @returns Sections separated by a visual divider, or a message when none exist.
 */
export function formatInstructions(sections: readonly string[]): string {
  return sections.length ? sections.join('\n\n──────────\n\n') : '(No system instructions available.)';
}
