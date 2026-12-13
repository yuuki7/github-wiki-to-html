/**
 * A page's source ranges, cut at the parser's offsets: verbatim code, math and
 * inline HTML, and rewritten raw HTML blocks.
 * @packageDocumentation
 */

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { visit } from "unist-util-visit";
import { rewriteHtmlStream } from "./html.ts";
import type { WikiLinkResolver } from "./resolver.ts";
import { formatDisplayMath, formatDollarMath } from "./math.ts";

export interface WikiTypedRange {
  /** First source offset. */
  start: number;

  /** Offset past the last. */
  end: number;

  /** What replaces the range. */
  replacement: string;
}

// Non-overlapping source ranges cut from the parser's own offsets: verbatim for code, math and
// inline HTML (wikilinks there stay literal), rewritten for raw HTML blocks. The gaps between
// ranges are rewritten as Markdown.

/** Verbatim and rewritten source ranges, cut at the parser's offsets. */
export const getTypedRanges = (source: string, resolver: WikiLinkResolver): WikiTypedRange[] => {
  const ranges: WikiTypedRange[] = [];

  // Block HTML is rewritten as one stream, so it is gathered apart first.
  const htmlBlocks: WikiTypedRange[] = [];

  // The parser records each node's source offsets, so ranges are cut from
  // the source itself, not recomputed from lines and columns.
  const tree = unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(source);
  visit(tree, (node, index, parent) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) {
      return;
    }
    switch (node.type) {
      case "inlineCode": {
        // GitHub's code math, $`...`$, is a code span between two "$" text
        // nodes: normalized to dollar math when its content survives as one.
        const code = getCodeMathRange(node, index, parent);
        ranges.push(code ?? { start, end, replacement: source.slice(start, end) });
        break;
      }
      case "code":
      case "inlineMath":
      case "math":
        // Math is normalized to the forms GitHub reads; code is verbatim.
        ranges.push(
          getMathRange(source, node) ?? { start, end, replacement: source.slice(start, end) },
        );
        break;
      case "html":
        // Block HTML may span several blocks and is rewritten together;
        // inline HTML is a tag, kept verbatim like code.
        if (parent?.type === "root") {
          htmlBlocks.push({ start, end, replacement: source.slice(start, end) });
        } else {
          ranges.push({ start, end, replacement: source.slice(start, end) });
        }
        break;
      default:
        break;
    }
  });

  // Rewrite the blocks as one document, then put each piece back in its range.
  const rewritten = rewriteHtmlStream(
    htmlBlocks.map((block) => block.replacement),
    resolver,
  );
  htmlBlocks.forEach((block, index) => {
    ranges.push({ ...block, replacement: rewritten[index] ?? block.replacement });
  });
  return ranges.sort((a, b) => a.start - b.start);
};

/**
 * GitHub's code math, `$` + a code span + `$`, as one range replaced by dollar
 * math; null when the code span stands alone. The dollar signs are the last
 * and first characters of the text nodes around it.
 * @param node - The code span.
 * @param index - Its position among its siblings.
 * @param parent - Its parent.
 * @returns The extended range, or null.
 */
const getCodeMathRange = (
  node: { value: string; position?: WikiSourcePosition | undefined },
  index: number | undefined,
  parent: { children?: unknown[] } | undefined,
): WikiTypedRange | null => {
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
  const replacement = formatDollarMath(node.value);
  return replacement === null ? null : { start: beforeEnd - 1, end: afterStart + 1, replacement };
};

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
const getMathRange = (
  source: string,
  node: {
    type: string;
    lang?: string | null | undefined;
    value: string;
    position?: WikiSourcePosition | undefined;
  },
): WikiTypedRange | null => {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) {
    return null;
  }
  const raw = source.slice(start, end);
  if (node.type === "code") {
    const dollars = node.lang === "math" ? formatDisplayMath(node.value) : null;
    return dollars === null ? null : { start, end, replacement: dollars };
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
  return { start, end, replacement };
};
