import fs from "node:fs";
import path from "node:path";
import type { Element, Root, Text } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { imageSize } from "image-size";
import type { ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import rehypeExpressiveCode, {
  createRenderer,
  definePlugin,
} from "rehype-expressive-code";
import { bundledLanguagesInfo } from "shiki";
import { unified } from "unified";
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

// The display name of each language Shiki knows, by its ID and
// by each of its aliases: py is an alias of Python, for example.
// A language Shiki does not know is missing here, and the
// language title plugin below falls back to the ID itself.
const languageNames = new Map<string, string>();
for (const info of bundledLanguagesInfo) {
  languageNames.set(info.id, info.name);
  for (const alias of info.aliases ?? []) {
    languageNames.set(alias, info.name);
  }
}

// Smart punctuation: prose is set with typographic marks —
// quotes curl, an apostrophe is a right single quote, three
// dots are an ellipsis, and hyphen runs are en and em dashes.
// The transform works on the parsed text, so it reaches
// everything a reader reads as text (a $...$ formula is text
// until the browser's MathJax renders it) and nothing else:
// code, whose characters are exact, and raw HTML are not
// text nodes and keep the characters they were written with.

// An Expressive Code plugin that titles every code block
// with its language. Expressive Code shows a frame title
// only when the block itself sets one, so a block without
// a title would show nothing. Setting the title here, from
// the language's display name, keeps the language visible
// on every block through the title display Expressive Code
// already has.
const languageTitle = definePlugin({
  name: "Language title",
  hooks: {
    // Runs after the frames plugin has had its chance to
    // find a title in the block's meta string or a file name
    // comment, and fills in the language only when neither
    // gave one.
    preprocessCode: ({ codeBlock }) => {
      // Plain text blocks have no language worth showing.
      if (codeBlock.props.title || !codeBlock.language) return;
      if (codeBlock.language === "plaintext") return;
      codeBlock.props.title =
        languageNames.get(codeBlock.language) ?? codeBlock.language;
    },
  },
});

// Images written with a relative path live beside the article's
// file and are served as site assets: the build copies them
// into the output's assets (see scripts/copy-assets.ts), and
// the reference is rewritten to that location. The element
// carries the image's own size, so the page does not move when
// the image loads. An editor can reference an image that is not
// there, or one no size can be read from; that warns and the
// page is published as written, instead of failing the whole
// build over one image.
const images = (assetDir: string) => (tree: Root) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "img") return;
    const src = node.properties?.src;
    if (typeof src !== "string") return;
    if (src.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(src)) return;
    const name = path.basename(src);
    node.properties.src = `/assets/${name}`;
    node.properties.loading = "lazy";
    node.properties.decoding = "async";
    const assetPath = path.join(assetDir, decodeURIComponent(name));
    let size;
    try {
      size = imageSize(fs.readFileSync(assetPath));
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.warn(
        `cannot resolve local image ${src} from ${assetDir}: ${detail}`,
      );
      return;
    }
    if (size.width === undefined || size.height === undefined) {
      console.warn(`image dimensions are unavailable for ${assetPath}`);
    }
    if (size.width !== undefined) node.properties.width = size.width;
    if (size.height !== undefined) node.properties.height = size.height;
  });
};

// Wraps every table the Markdown produces in a container
// that scrolls sideways. The step runs before raw HTML is
// parsed into elements, so a table the author wrote as HTML
// — their own markup, already exactly what they meant — is
// left as written.
//
// A table wider than the article column cannot be made to
// fit: with automatic table layout its width is set by its
// contents. The choices are to let it stretch the page, to
// force it narrower and break the cell text wherever the
// width runs out, or to restyle the table element itself
// so it can scroll, which costs the table its meaning for
// assistive technology. Wrapping is the remaining option:
// the table stays exactly as it is, and the container,
// whose only job is scrolling, takes the overflow. The
// container is focusable so the table can also be scrolled
// with a keyboard.
const tableWrap = () => (tree: Root) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "table" || !parent || index === undefined) return;
    (parent as Root | Element).children[index] = {
      type: "element",
      tagName: "div",
      properties: { className: ["table-scroll"], tabIndex: 0 },
      children: [node],
    };
  });
};

// The text of a heading, for the table of contents.
const headingText = (node: Element): string =>
  node.children
    .map((child) => {
      if (child.type === "text") return child.value;
      if (child.type === "element") return headingText(child);
      return "";
    })
    .join("");

// Detects whether the rendered HAST tree contains any mathematics
// (inline $...$ / \(...\), display $$...$$ / \[...\], or GitHub
// code-math $`...`$), skipping code/pre/style/script elements.
export function treeHasMath(tree: Root): boolean {
  let found = false;
  const walk = (node: Root | Element): void => {
    if (found) return;
    if (node.type === "element") {
      if (
        node.tagName === "pre" ||
        node.tagName === "code" ||
        node.tagName === "script" ||
        node.tagName === "style"
      ) {
        return;
      }
      for (let i = 0; i < node.children.length; i += 1) {
        const child = node.children[i]!;
        if (
          child.type === "element" &&
          child.tagName === "code" &&
          i > 0 &&
          i + 1 < node.children.length
        ) {
          const prev = node.children[i - 1];
          const next = node.children[i + 1];
          if (
            prev?.type === "text" &&
            next?.type === "text" &&
            prev.value.endsWith("$") &&
            next.value.startsWith("$")
          ) {
            found = true;
            return;
          }
        }
        if (child.type === "text") {
          if (
            /\$[^$\n]+\$|\$\$[\s\S]+?\$\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/.test(
              child.value,
            )
          ) {
            found = true;
            return;
          }
        } else if (child.type === "element") {
          walk(child);
        }
      }
      return;
    }
    for (const child of node.children) {
      if (child.type === "element") walk(child);
    }
  };
  walk(tree);
  return found;
}

// Processes one article's Markdown body into a hast tree,
// and collects its headings on the way. The pipeline is the
// unified one: GFM parsing, smart punctuation, heading ids,
// then the site's own steps — image references and table
// wrapping — and code blocks rendered by Expressive Code.
// The tree becomes JSX in lib/render-article.tsx. Math is
// left as the $...$ text the authors wrote; MathJax renders
// it in the reader's browser, as the site has always done.
export async function processMarkdown(
  body: string,
  assetDir: string,
): Promise<{ tree: Root; headings: Heading[]; hasMath: boolean }> {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSmartypants, { dashes: "oldschool" })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(tableWrap)
    .use(rehypeExpressiveCode, {
      themes: ["github-light"],
      // The code background is GitHub's code block grey instead
      // of the theme's white, so a block reads as a block on
      // the page.
      styleOverrides: {
        codeBackground: "#f6f8fa",
        frames: { editorBackground: "#f6f8fa" },
      },
      // Code is preserved as written: Expressive Code's own
      // default replaces tabs with spaces.
      tabWidth: 0,
      // A block in a language Shiki does not know falls back
      // to plain text by design — the wiki's authors write
      // whatever languages they write — so the warning that
      // comes with the fallback is not news and is not logged.
      logger: { warn: () => {} },
      plugins: [languageTitle],
      // Expressive Code's own scripts are not emitted. A page
      // reached by the shell's in-place navigation cannot run
      // the scripts its document carries, so behaviour that
      // must work on every page — the copy buttons, keyboard
      // access to wide blocks — is the shell's, and the scripts
      // would only duplicate it on pages loaded in full.
      customCreateRenderer: async (options) => {
        const renderer = await createRenderer(options);
        return { ...renderer, jsModules: [] };
      },
    })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(images, assetDir);
  const tree = (await processor.run(processor.parse(body))) as Root;

  const headings: Heading[] = [];
  visit(tree, "element", (node) => {
    const match = /^h([2-6])$/.exec(node.tagName);
    if (!match) return;
    const id = node.properties?.id;
    if (typeof id !== "string") return;
    headings.push({
      depth: Number(match[1]),
      slug: id,
      text: headingText(node),
    });
  });

  return { tree, headings, hasMath: treeHasMath(tree) };
}
