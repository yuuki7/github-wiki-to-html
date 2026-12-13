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
export const displayMath = (content: string): string | null => {
  const trimmed = content.trim();
  return trimmed === "" || trimmed.includes("$") ? null : `$$${trimmed}$$`;
};

/**
 * Content as dollar math: trimmed (or the delimiters would not pair), no inner
 * dollar, multi-line content as display math. Null when it cannot be written.
 * @param content - The math's content.
 * @returns The delimited form, or null.
 */
export const dollarMath = (content: string): string | null => {
  const trimmed = content.trim();
  if (trimmed === "" || trimmed.includes("$")) {
    return null;
  }
  // No padding: a newline after the delimiter would become part of the math's text.
  return trimmed.includes("\n") ? `$$${trimmed}$$` : `$${trimmed}$`;
};
