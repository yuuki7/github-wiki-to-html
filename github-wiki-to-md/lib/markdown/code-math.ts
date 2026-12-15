/**
 * Math source ranges: code math and math blocks normalized to the dollar
 * forms, cut at the parser's offsets.
 * @packageDocumentation
 */

import { formatDisplayMath, formatDollarMath } from "./math.ts";

export interface WikiTypedRange {
  /** First source offset. */
  start: number;

  /** Offset past the last. */
  end: number;

  /** What replaces the range. */
  replacement: string;
}

/**
 * GitHub's code math, `$` + a code span + `$`, as one range replaced by dollar
 * math; null when the code span stands alone. The dollar signs are the last
 * and first characters of the text nodes around it.
 * @param node - The code span.
 * @param index - Its position among its siblings.
 * @param parent - Its parent.
 * @returns The extended range, or null.
 */
export function getCodeMathRange(
  source: string,
  node: { value: string; position?: WikiSourcePosition | undefined },
  index: number | undefined,
  parent: { children?: unknown[] } | undefined,
): WikiTypedRange | null {
  if (index === undefined || !parent?.children) {
    return null;
  }
  const children = parent.children as {
    type: string;
    value?: string;
    position?: WikiSourcePosition;
  }[];
  const before = children[index - 1];
  const after = children[index + 1];
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (
    before?.type !== "text" ||
    after?.type !== "text" ||
    start === undefined ||
    end === undefined
  ) {
    return null;
  }
  if (!(before.value ?? "").endsWith("$") || !(after.value ?? "").startsWith("$")) {
    return null;
  }
  const beforeEnd = before.position?.end.offset;
  const afterStart = after.position?.start.offset;
  if (beforeEnd === undefined || afterStart === undefined) {
    return null;
  }

  if (!hasDollarDelimiters(source, beforeEnd - 1, afterStart)) {
    return null;
  }
  const replacement = formatDollarMath(node.value);
  return replacement === null
    ? null
    : {
        start: beforeEnd - 1,
        end: afterStart + 1,
        replacement: addContinuation(source, beforeEnd - 1, replacement),
      };
}

/** The source offsets of a node: what the parser records. */
interface WikiSourcePosition {
  start: { offset?: number | undefined };
  end: { offset?: number | undefined };
}

/**
 * A math node's normalized range ($`...`$ to $...$, a math block to $$...$$),
 * or null for a non-math code block.
 * @param source - The page source.
 * @param node - A code or math node.
 * @returns The range with its replacement, or null.
 */
export function getMathRange(
  source: string,
  node: {
    type: string;
    lang?: string | null | undefined;
    meta?: string | null | undefined;
    value: string;
    position?: WikiSourcePosition | undefined;
  },
): WikiTypedRange | null {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) {
    return null;
  }
  const raw = source.slice(start, end);
  if (node.type === "code") {
    // A meta string (```math title) has no dollar form: the block is
    // left verbatim, meta and all, rather than silently dropped.
    const dollars = node.lang === "math" && !node.meta ? formatDisplayMath(node.value) : null;
    return dollars === null
      ? null
      : { start, end, replacement: addContinuation(source, start, dollars) };
  }
  if (node.type === "math") {
    return { start, end, replacement: raw };
  }

  // $$...$$ is display already; $`...`$ is code math, unwrapped; the rest
  // is the canonical $...$ form.
  const code = /^(`+)([\s\S]*?)\1$/u.exec(node.value);
  const replacement =
    raw.startsWith("$`") && raw.endsWith("`$")
      ? (formatDollarMath(code?.[2] ?? "") ?? raw)
      : raw.startsWith("$$") && raw.endsWith("$$")
        ? raw
        : `$${node.value}$`;
  return { start, end, replacement: addContinuation(source, start, replacement) };
}

/** Whether the character at an offset is backslash-escaped in the source. */
function isEscaped(source: string, offset: number): boolean {
  let backslashes = 0;
  for (let i = offset - 1; i >= 0 && source[i] === "\\"; i -= 1) {
    backslashes += 1;
  }
  return backslashes % 2 === 1;
}

/**
 * A normalized replacement's later lines, prefixed as the block's first
 * line is: a math block in a list item or a quote keeps every line in
 * the item or the quote. A list marker becomes spaces -- the marker
 * belongs to the first line only.
 */
function addContinuation(source: string, start: number, replacement: string): string {
  if (!replacement.includes("\n")) {
    return replacement;
  }
  const lineStart = source.lastIndexOf("\n", start - 1) + 1;
  const prefix = source.slice(lineStart, start);
  if (!/^[ \t>]*(?:[-*+]|\d+[.)])?[ \t]*$/u.test(prefix)) {
    return replacement;
  }
  const continuation = prefix.replace(/[-*+]|\d+[.)]/u, (marker) => " ".repeat(marker.length));
  if (continuation.trim() === "" && !continuation.includes(">")) {
    return replacement
      .split("\n")
      .map((line, index) => (index === 0 || line === "" ? line : continuation + line))
      .join("\n");
  }
  return replacement
    .split("\n")
    .map((line, index) =>
      index === 0 ? line : line === "" ? continuation.trimEnd() : continuation + line,
    )
    .join("\n");
}

/**
 * Whether both offsets hold an unescaped dollar in the source itself: a
 * decoded entity (&#36;) is not one, and cutting at its decoded offset
 * would sever it; an escaped dollar is text, not a delimiter.
 */
function hasDollarDelimiters(source: string, before: number, after: number): boolean {
  return (
    source[before] === "$" &&
    source[after] === "$" &&
    !isEscaped(source, before) &&
    !isEscaped(source, after)
  );
}
