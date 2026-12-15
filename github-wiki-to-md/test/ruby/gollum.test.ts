// Corpus layer, run via pnpm exec nx test-ruby, never in the unit run:
// needs the wiki submodule and the Ruby gems; the target converts
// first, so data/md is current.

// Gollum compatibility: gollum-lib renders each wiki page; the
// converter's Markdown renders through the same (patched) Markdown
// engine; canonical forms must match.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { parseFragment } from "parse5";
import { parse as parseYaml } from "yaml";

const rootPath = path.join(import.meta.dirname, "..", "..", "..");
const wikiPath = path.join(rootPath, "github-wiki-to-md", "test", "fixtures", "test-wiki");
const mdDir = path.join(rootPath, "data", "md");
const site = JSON.parse(fs.readFileSync(path.join(rootPath, "data", "site.json"), "utf8")) as {
  language: string;
};

// The converted tree, read here rather than through the site's content
// layer: this is the module's test, and the module does not depend on the
// site. A file's front matter is the YAML between its --- lines.
const frontMatter = (text: string): { data: Record<string, unknown>; body: string } => {
  if (!text.startsWith("---\n")) {
    return { data: {}, body: text };
  }
  const end = text.indexOf("\n---\n", 4);
  if (end === -1) {
    return { data: {}, body: text };
  }
  return {
    data: parseYaml(text.slice(4, end)) as Record<string, unknown>,
    body: text.slice(end + 5),
  };
};

// Pages compared, by slug: every article original, plus special pages
// in the site language. Slugs absent from the wiki are skipped by the
// oracle.
const convertedPages = (): Record<string, string> => {
  const pages: Record<string, string> = {};
  const walk = (dir: string): void => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        walk(full);
        continue;
      }
      if (!name.endsWith(".md")) {
        continue;
      }
      const { data, body } = frontMatter(fs.readFileSync(full, "utf8"));
      const slug = typeof data["slug"] === "string" ? data["slug"] : "";
      if (data["type"] === "article" && data["translation"] !== true) {
        pages[slug] = body;
      }
      if (data["type"] === "special" && data["language"] === site.language) {
        pages[slug] = body;
      }
    }
  };
  walk(mdDir);
  return pages;
};

// Converter hrefs carry a language prefix; gollum's do not.
const languagePrefix = /^\/(?:ar|de|en|ja|zh|zh-hant)(?=\/|$)/u;

// Percent-decoded first, so encoded and plain spellings of one target
// compare equal.
const normalizeHref = (href: string): string => {
  const decoded = decodeURI(href);
  // gollum links the page file by its title ("/Bear arithmetic.md"),
  // the converter the page URL by its slug: compared by page, not
  // by spelling.
  const withoutMd = decoded.replace(/\.md(?=#|$)/u, "").replaceAll(" ", "-");
  return withoutMd.replace(languagePrefix, "");
};

// Src as a root-relative path: the converter writes it without the
// leading slash gollum writes.
const normalizeSrc = (src: string): string => {
  const decoded = decodeURI(src);
  return decoded.startsWith("/") ? decoded : `/${decoded}`;
};

// class/rel dropped on every tag (gollum decorates links/headings;
// converter classes elsewhere uncompared); image width/height/alt go
// (only converter adds them). Sorted by name: order is not meaning.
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

// Canonical string for both documents: renderer decoration is
// normalized away below; each rule is commented where it applies.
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
      // Whitespace runs fold: renderer line breaks are not meaning.
      const text = (entry.value ?? "").replace(/\s+/gu, " ");
      return text.trim() === "" ? "" : `T:${text}`;
    }
    // Comments and doctype are not content.
    if (entry.nodeName === "#comment" || entry.nodeName === "#documentType") {
      return "";
    }
    if (entry.tagName === undefined) {
      return (entry.childNodes ?? []).map(walk).join("");
    }
    const children = (entry.childNodes ?? []).map(walk).join("");
    if (entry.tagName === "a" && children === "") {
      // Empty anchors are dropped (gollum emits one before each heading;
      // a converted empty link would also vanish).
      return "";
    }
    const attrs = canonicalAttributes(entry.tagName, entry.attrs ?? []);
    // Math is its content, not its wrapper: gollum renders it as <code>, a
    // converted page as <span>, and both mean the same math.
    if ((entry.attrs ?? []).some((attr) => attr.name === "data-math-style")) {
      // Math whitespace at the edges is not content.
      return `MATH(${children.replace(/^T:\s*/u, "T:").trimEnd()})`;
    }
    if (entry.tagName === "pre") {
      // The block's text, whatever wrapper and highlighting the
      // renderer put around it.
      return `PRE(${textOf(entry).replace(/\s+/gu, " ").trim()})`;
    }
    // Inline code's trailing whitespace is not part of the code.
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
    const raw = execFileSync("bundle", ["exec", "ruby", "test/ruby/render.rb", wikiPath, tmp], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(raw) as Record<string, { gollum: string; converted: string }>;
  } finally {
    fs.rmSync(tmp, { force: true });
  }
};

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
