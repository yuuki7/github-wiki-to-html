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
import type { LinkResolver } from "./resolver.ts";

/** The source offsets of a node: what the parser records. */
interface SourcePosition {
  start: { offset?: number | undefined };
  end: { offset?: number | undefined };
}

export interface TypedRange {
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
export const typedRanges = (source: string, resolver: LinkResolver): TypedRange[] => {
  const ranges: TypedRange[] = [];

  // Block HTML is rewritten as one stream, so it is gathered apart first.
  const htmlBlocks: TypedRange[] = [];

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
        // nodes: normalized to dollar math, $...$, the portable form.
        ranges.push(
          codeMathRange(node, index, parent) ?? {
            start,
            end,
            replacement: source.slice(start, end),
          },
        );
        break;
      }
      case "code":
      case "math":
      case "inlineMath":
        // Code and math are verbatim, except that math is normalized.
        ranges.push(
          mathRange(source, node) ?? { start, end, replacement: source.slice(start, end) },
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
 * The range of GitHub's code math, `$` + a code span + `$`, as one range
 * replaced by `$code$`; null when the code span stands alone. The dollar signs
 * are the last and first characters of the text nodes around it.
 * @param node - The code span.
 * @param index - Its position among its siblings.
 * @param parent - Its parent.
 * @returns The extended range, or null.
 */
const codeMathRange = (
  node: { value: string; position?: SourcePosition | undefined },
  index: number | undefined,
  parent: { children?: unknown[] } | undefined,
): TypedRange | null => {
  if (index === undefined || !parent?.children) {
    return null;
  }
  const children = parent.children as { type: string; value?: string; position?: SourcePosition }[];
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
  const beforeText = before.value ?? "";
  const afterText = after.value ?? "";
  if (!beforeText.endsWith("$") || !afterText.startsWith("$")) {
    return null;
  }
  const beforeEnd = before.position?.end.offset;
  const afterStart = after.position?.start.offset;
  if (beforeEnd === undefined || afterStart === undefined) {
    return null;
  }
  return { start: beforeEnd - 1, end: afterStart + 1, replacement: `$${node.value}$` };
};

/**
 * The normalized range of a math node: GitHub's forms are $...$ inline,
 * $$...$$ display and $`...`$ code math (kept as $...$), and a math code
 * block becomes $$...$$. Null for an ordinary code block.
 * @param source - The page source.
 * @param node - The code or math node.
 * @returns The range with its normalized replacement, or null.
 */
const mathRange = (
  source: string,
  node: {
    type: string;
    lang?: string | null | undefined;
    value: string;
    position?: SourcePosition | undefined;
  },
): TypedRange | null => {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) {
    return null;
  }
  if (node.type === "code") {
    return node.lang === "math"
      ? { start, end, replacement: `$$\n${node.value.replace(/\n$/u, "")}\n$$` }
      : null;
  }
  if (node.type === "math") {
    return { start, end, replacement: source.slice(start, end) };
  }
  const raw = source.slice(start, end);
  const code = /^(`+)([\s\S]*?)\1$/u.exec(node.value);
  let replacement = `$${node.value}$`;
  if (raw.startsWith("$`") && raw.endsWith("`$")) {
    replacement = `$${code?.[2] ?? node.value}$`;
  } else if (raw.startsWith("$$") && raw.endsWith("$$")) {
    replacement = `$$${node.value}$$`;
  }
  return { start, end, replacement };
};
