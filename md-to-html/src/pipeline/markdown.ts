import fs from "node:fs";
import path from "node:path";
import type { Element, Root } from "hast";
import { imageSize } from "image-size";
import rehypeExpressiveCode from "rehype-expressive-code";
import { unified } from "unified";
import { expressiveCodeOptions } from "./expressive-code";
import remarkSmartypants from "remark-smartypants";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import { visit } from "unist-util-visit";

// A rendered h2-h6 heading for the contents list: depth, slug id, text.
export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

// Relative images are flattened to /assets/<basename>, sized to avoid
// layout shift, and lazy-loaded. Missing files warn; the rewritten
// reference still publishes.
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

// Wrap Markdown tables in a focusable sideways-scroll container, before
// raw HTML parsing, so wide tables scroll instead of squashing and stay
// keyboard-reachable.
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

// Math stays the text MathJax reads, verbatim: each math node becomes a
// private-use placeholder while smart punctuation runs, then is written
// back with the source's delimiters ($$...$$ is display, in a paragraph too).
/** The Markdown node shape the math steps walk. */
interface MdNode {
  type: string;
  value?: string | undefined;
  children?: MdNode[];
  position?:
    | { start: { offset?: number | undefined }; end: { offset?: number | undefined } }
    | undefined;
}

interface MathProtection {
  protect: () => (tree: MdNode) => void;
  restore: () => (tree: MdNode) => void;
  found: () => boolean;
}

const mathProtection = (body: string): MathProtection => {
  let marker = "\u{e000}";
  while (body.includes(marker)) {
    marker += "\u{e000}";
  }
  const placeholder = (index: number): string => `${marker}${index}\u{e001}`;
  const pattern = new RegExp(`${marker}(\\d+)\u{e001}`, "gu");
  const texts: string[] = [];

  const protect = () => (tree: MdNode) => {
    const walk = (node: MdNode): void => {
      if (!node.children) {
        return;
      }
      node.children = node.children.map((child) => {
        if (child.type === "inlineMath" || child.type === "math") {
          const start = child.position?.start.offset;
          const display =
            child.type === "math" || (start !== undefined && body.startsWith("$$", start));
          const delimiter = display ? "$$" : "$";
          texts.push(`${delimiter}${child.value ?? ""}${delimiter}`);
          return { type: "text", value: placeholder(texts.length - 1) };
        }
        walk(child);
        return child;
      });
    };
    walk(tree);
  };

  const restore = () => (tree: MdNode) => {
    const walk = (node: MdNode): void => {
      if (!node.children) {
        return;
      }
      node.children = node.children.flatMap((child) => {
        if (child.type !== "text" || child.value === undefined) {
          walk(child);
          return [child];
        }
        const parts = child.value.split(pattern);
        if (parts.length === 1) {
          return [child];
        }
        return parts
          .map((part, index) => (index % 2 === 1 ? (texts[Number(part)] ?? "") : part))
          .filter((part) => part !== "")
          .map((part) => ({ type: "text", value: part }));
      });
    };
    walk(tree);
  };

  return { protect, restore, found: () => texts.length > 0 };
};

// Tags whose text is not prose math; code-math is detected separately.
const nonMathTags = new Set(["pre", "code", "script", "style"]);

// Math forms to detect in text the parser did not read as math (raw
// HTML); Markdown math is known from its nodes. Inline $...$ stays on
// one line so stray dollar amounts pair up less often.
const mathTextPattern = /\$[^$\n]+\$|\$\$[\s\S]+?\$\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/u;

// Code-math shape: a <code> whose neighbouring text ends and starts with
// "$".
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

// Whether the tree contains math MathJax would find, code-math included.
const hasMath = (tree: Root): boolean => {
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

// Markdown to hast with headings and a hasMath flag: GFM, smart
// punctuation, table wrapping, code blocks, raw HTML, heading ids, images.
// Math stays text for MathJax.
export const processMarkdown = async (
  body: string,
  assetDir: string,
): Promise<{ tree: Root; headings: Heading[]; hasMath: boolean }> => {
  const math = mathProtection(body);
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(math.protect)
    .use(remarkSmartypants, { dashes: "oldschool" })
    .use(math.restore)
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

  return { tree, headings, hasMath: math.found() || hasMath(tree) };
};
