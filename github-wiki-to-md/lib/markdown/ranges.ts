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
  visit(tree, (node, _index, parent) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) {
      return;
    }
    switch (node.type) {
      case "inlineCode":
      case "code":
      case "math":
      case "inlineMath":
        // Verbatim: code and math keep every byte they were written with.
        ranges.push({ start, end, replacement: source.slice(start, end) });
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
