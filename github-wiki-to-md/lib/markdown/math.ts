/**
 * Writing math in the forms GitHub reads, and only when it can be written so:
 * the delimiters must pair, so the content is trimmed and must hold no dollar.
 * @packageDocumentation
 */

/**
 * A block's content as display math (no inner dollar, non-empty), or null.
 * @param content - The block's text.
 * @returns The $$-delimited form, or null.
 */
export const formatDisplayMath = (content: string): string | null => {
  const trimmed = content.trim();
  return trimmed === "" || trimmed.includes("$") ? null : `$$${trimmed}$$`;
};

/**
 * Content as inline dollar math: trimmed (or the delimiters would not pair),
 * and with no inner dollar. The content itself is never read or rewritten.
 * @param content - The math's content.
 * @returns The delimited form, or null.
 */
export const formatDollarMath = (content: string): string | null => {
  const trimmed = content.trim();
  if (trimmed === "" || trimmed.includes("$")) {
    return null;
  }
  // Inline, always: only the whitespace the delimiters cannot have is eaten.
  // The content's own lines stay, and nothing in it is read as LaTeX.
  return `$${trimmed}$`;
};
