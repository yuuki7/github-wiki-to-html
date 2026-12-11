import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { parseFragment } from "parse5";
import { mdDir, readEntries } from "../../lib/pipeline/content.ts";

// The Gollum compatibility check: the real gollum-lib renders the test
// wiki, and the converter's Markdown for the same page is rendered by
// the same Markdown engine gollum-lib uses (see compat/oracle/render.rb),
// so the two documents can be compared by what they mean.
//
// This is the corpus layer, like the browser suite: it needs the wiki
// submodule, the built converter output (data/md/, so run
// `pnpm exec nx build-convert` first) and the Ruby oracle's gems. It is
// not part of the unit suite.

const wikiPath = path.join(import.meta.dirname, "..", "..", "data", "wiki");
const site = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, "..", "..", "data", "site.json"), "utf8"),
) as { language: string };

// The pages to compare, by slug: the original of every article, and the
// special pages in the site's language. Their Markdown is what gollum's
// own render of the wiki page is compared with.
const convertedPages = (): Record<string, string> => {
  const pages: Record<string, string> = {};
  for (const entry of readEntries(mdDir)) {
    if (entry.data.kind === "article" && !entry.data.translation) {
      pages[entry.data.slug] = entry.body;
    }
    if (entry.data.kind === "special" && entry.data.language === site.language) {
      pages[entry.data.slug] = entry.body;
    }
  }
  return pages;
};

// Both documents as one canonical string: the same elements, attributes
// and text. Differences that are the renderer's decoration rather than
// the document's meaning are normalized away, each named here:
//  - class and rel: gollum decorates wiki links and headings;
//  - anchor hrefs: gollum links the page file (/Page.md), the converter
//    the page URL (/Page or /ja/Page); compared by page, not spelling;
//  - image dimensions and alt text: the converter adds the file's size
//    and an alt from the file name, gollum does not, and a relative
//    image src is read as the root it resolves to;
//  - code blocks: compared by their text, since gollum's code filter
//    wraps and highlights them differently (a language class, spans);
//  - empty anchors: gollum puts one before each heading;
//  - whitespace: collapsed, and whitespace-only text dropped;
//  - code text: the trailing newline of a fenced block is dropped.
const languagePrefix = /^\/(?:ar|de|en|ja|zh|zh-hant)(?=\/|$)/u;

const normalizeHref = (href: string): string => {
  const decoded = decodeURI(href);
  // gollum links a page by its title ("/Bear arithmetic"), the
  // converter by its slug ("/Bear-arithmetic"): one page.
  const withoutMd = decoded.replace(/\.md(?=#|$)/u, "").replaceAll(" ", "-");
  return withoutMd.replace(languagePrefix, "");
};

// An image's source as one absolute path: the converter writes it
// relative to the page, gollum absolute.
const normalizeSrc = (src: string): string => {
  const decoded = decodeURI(src);
  return decoded.startsWith("/") ? decoded : `/${decoded}`;
};

const canonicalAttributes = (tagName: string, attrs: { name: string; value: string }[]): string =>
  attrs
    .filter((attr) => {
      if (attr.name === "class" || attr.name === "rel") {
        return false;
      }
      return !(
        tagName === "img" &&
        (attr.name === "width" || attr.name === "height" || attr.name === "alt")
      );
    })
    .map((attr) => ({
      name: attr.name,
      value:
        attr.name === "href"
          ? normalizeHref(attr.value)
          : attr.name === "src"
            ? normalizeSrc(attr.value)
            : attr.value,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((attr) => `${attr.name}="${attr.value}"`)
    .join(" ");

const textOf = (node: { value?: string; childNodes?: unknown[] }): string =>
  (node.value ?? "") +
  (node.childNodes ?? [])
    .map((child) => textOf(child as { value?: string; childNodes?: unknown[] }))
    .join("");

const canonical = (html: string): string => {
  const walk = (node: unknown): string => {
    if (typeof node !== "object" || node === null) {
      return "";
    }
    const entry = node as {
      nodeName: string;
      tagName?: string;
      value?: string;
      attrs?: { name: string; value: string }[];
      childNodes?: unknown[];
    };
    if (entry.nodeName === "#text") {
      const text = (entry.value ?? "").replace(/\s+/gu, " ");
      return text.trim() === "" ? "" : `T:${text}`;
    }
    if (entry.nodeName === "#comment" || entry.nodeName === "#documentType") {
      return "";
    }
    if (entry.tagName === undefined) {
      return (entry.childNodes ?? []).map(walk).join("");
    }
    const children = (entry.childNodes ?? []).map(walk).join("");
    if (entry.tagName === "a" && children === "") {
      return "";
    }
    const attrs = canonicalAttributes(entry.tagName, entry.attrs ?? []);
    if (entry.tagName === "pre") {
      // The block's text, whatever wrapper and highlighting the
      // renderer put around it.
      return `PRE(${textOf(entry).replace(/\s+/gu, " ").trim()})`;
    }
    const text = entry.tagName === "code" ? children.trimEnd() : children;
    return `<${entry.tagName} ${attrs}>${text}</${entry.tagName}>`;
  };
  return walk(parseFragment(html));
};

const oracle = (): Record<string, { gollum: string; converted: string }> => {
  const pages = convertedPages();
  const tmp = path.join(os.tmpdir(), `gollum-oracle-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify(pages));
  try {
    const raw = execFileSync("bundle", ["exec", "ruby", "compat/oracle/render.rb", wikiPath, tmp], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(raw) as Record<string, { gollum: string; converted: string }>;
  } finally {
    fs.rmSync(tmp, { force: true });
  }
};

// The pages whose canonical forms still differ, with a short context of
// the first difference, for the failure message.
const differing = (rendered: Record<string, { gollum: string; converted: string }>) => {
  const found: { page: string; expected: string; actual: string }[] = [];
  for (const [page, { gollum, converted }] of Object.entries(rendered)) {
    const expected = canonical(gollum);
    const actual = canonical(converted);
    if (expected !== actual) {
      let at = 0;
      while (at < expected.length && expected[at] === actual[at]) {
        at += 1;
      }
      found.push({
        page,
        expected: expected.slice(Math.max(0, at - 80), at + 160),
        actual: actual.slice(Math.max(0, at - 80), at + 160),
      });
    }
  }
  return found;
};

test("the converter's Markdown means what gollum's wiki render means", () => {
  const rendered = oracle();
  assert.ok(Object.keys(rendered).length > 10, "the oracle compared too few pages");
  const found = differing(rendered);
  assert.deepEqual(
    found,
    [],
    `pages that differ from gollum:\n${found
      .map((d) => `\n${d.page}\n  gollum:    ${d.expected}\n  converted: ${d.actual}`)
      .join("\n")}`,
  );
});
