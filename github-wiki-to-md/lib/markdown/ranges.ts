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
import { type WikiTypedRange, getCodeMathRange, getMathRange } from "./code-math.ts";

/** Verbatim and rewritten source ranges, cut at the parser's offsets. */
export function getTypedRanges(source: string, resolver: WikiLinkResolver): WikiTypedRange[] {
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
        const code = getCodeMathRange(source, node, index, parent);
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
}
