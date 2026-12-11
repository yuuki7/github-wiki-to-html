import fs from "node:fs";
import path from "node:path";
import type { Element, Root } from "hast";
import { imageSize } from "image-size";
import rehypeExpressiveCode from "rehype-expressive-code";
import { unified } from "unified";
import { expressiveCodeOptions } from "./expressive-code";
import remarkSmartypants from "remark-smartypants";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import { visit } from "unist-util-visit";

// One heading of a rendered article, for the table of contents:
// its depth, the id the renderer gave it, and its text.
export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

// Relative-path images live beside the article file and are served as assets:
// the build copies them (scripts/copy-assets.ts) and the reference is rewritten.
// The element carries its size so the page does not move; a missing image warns.
const images = (assetDir: string) => (tree: Root) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "img") {
      return;
    }
    const src = node.properties?.src;
    if (typeof src !== "string") {
      return;
    }
    if (src.startsWith("/") || /^[a-z][a-z0-9+.-]*:/iu.test(src)) {
      return;
    }
    const name = path.basename(src);
    node.properties.src = `/assets/${name}`;
    node.properties.loading = "lazy";
    node.properties.decoding = "async";
    const assetPath = path.join(assetDir, decodeURIComponent(name));
    let size: ReturnType<typeof imageSize> | null = null;
    try {
      size = imageSize(fs.readFileSync(assetPath));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.warn(`cannot resolve local image ${src} from ${assetDir}: ${detail}`);
      return;
    }
    if (size === null) {
      return;
    }
    if (size.width === undefined || size.height === undefined) {
      console.warn(`image dimensions are unavailable for ${assetPath}`);
    }
    if (size.width !== undefined) {
      node.properties.width = size.width;
    }
    if (size.height !== undefined) {
      node.properties.height = size.height;
    }
  });
};

// Wraps each Markdown table in a focusable sideways-scroll container, before
// raw HTML is parsed, so an author's own HTML table is left as written. A wide
// table cannot fit the column; scrolling the wrapper keeps the table's meaning.
const tableWrap = () => (tree: Root) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "table" || !parent || index === undefined) {
      return;
    }
    (parent as Root | Element).children[index] = {
      type: "element",
      tagName: "div",
      properties: { className: ["overflow-x-auto"], tabIndex: 0 },
      children: [node],
    };
  });
};

// The text of a heading, for the table of contents.
const headingText = (node: Element): string =>
  node.children
    .map((child) => {
      if (child.type === "text") {
        return child.value;
      }
      if (child.type === "element") {
        return headingText(child);
      }
      return "";
    })
    .join("");

// Tags whose contents are never mathematics: code is exact text,
// and script/style are not prose.
const nonMathTags = new Set(["pre", "code", "script", "style"]);

// The forms MathJax finds: inline $...$ and \(...\), display
// $$...$$ and \[...\]. An inline $...$ never spans a line.
const mathTextPattern = /\$[^$\n]+\$|\$\$[\s\S]+?\$\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/u;

// GitHub's code math, $`...`$, arrives as a <code> element between
// two "$" text nodes, which the delimiter search cannot read.
const isCodeMath = (
  children: (Root["children"][number] | Element["children"][number])[],
  index: number,
): boolean => {
  const child = children[index];
  if (child?.type !== "element" || child.tagName !== "code") {
    return false;
  }
  const before = children[index - 1];
  const after = children[index + 1];
  return (
    before?.type === "text" &&
    after?.type === "text" &&
    before.value.endsWith("$") &&
    after.value.startsWith("$")
  );
};

// Detects whether the rendered HAST tree contains any mathematics,
// skipping code/pre/style/script elements.
const treeHasMath = (tree: Root): boolean => {
  let found = false;
  const walk = (node: Root | Element): void => {
    if (found) {
      return;
    }
    if (node.type === "element" && nonMathTags.has(node.tagName)) {
      return;
    }
    for (let i = 0; i < node.children.length; i += 1) {
      if (isCodeMath(node.children, i)) {
        found = true;
        return;
      }
      const child = node.children[i]!;
      if (child.type === "text") {
        if (mathTextPattern.test(child.value)) {
          found = true;
          return;
        }
      } else if (child.type === "element") {
        walk(child);
      }
    }
  };
  walk(tree);
  return found;
};

// One article body as a hast tree, with its headings. GFM, smart punctuation,
// heading ids, then the site's steps (images, table wrapping) and Expressive
// Code blocks. Math stays as written text for MathJax.
export const processMarkdown = async (
  body: string,
  assetDir: string,
): Promise<{ tree: Root; headings: Heading[]; hasMath: boolean }> => {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSmartypants, { dashes: "oldschool" })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(tableWrap)
    .use(rehypeExpressiveCode, expressiveCodeOptions)
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(images, assetDir);
  const tree = (await processor.run(processor.parse(body))) as Root;

  const headings: Heading[] = [];
  visit(tree, "element", (node) => {
    const match = /^h(?<depth>[2-6])$/u.exec(node.tagName);
    if (!match?.groups) {
      return;
    }
    const id = node.properties?.id;
    if (typeof id !== "string") {
      return;
    }
    headings.push({
      depth: Number(match.groups.depth),
      slug: id,
      text: headingText(node),
    });
  });

  return { tree, headings, hasMath: treeHasMath(tree) };
};
