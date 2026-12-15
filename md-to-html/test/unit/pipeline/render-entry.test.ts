import assert from "node:assert/strict";
import path from "node:path";
import { createElement } from "react";
import { test } from "vitest";
import { renderEntry } from "../../../src/pipeline/render-entry.ts";
import type { AnchorProps } from "../../../src/pipeline/render-article.ts";
import { mdDir, type PageEntry } from "../../../src/pipeline/content.ts";

// A stand-in link component: rendering is not what these tests pin,
// only the cache.
const Anchor = ({ href, children }: AnchorProps) => createElement("a", { href }, children);

const article = (id: string, body: string): PageEntry => ({
  id,
  filePath: `${id}.md`,
  assetDir: id.split("/")[0] ?? ".",
  data: {
    type: "article",
    title: id,
    slug: id,
    author: "fixture",
    creation_date: "2025-01-01T00:00:00Z",
    modified_date: "2025-01-01T00:00:00Z",
    language: "en",
  },
  body,
});

test("renderEntry renders a body once, and every caller gets the same promise", async () => {
  const entry = article("en/Same", "## Section\n\nText.");
  const first = renderEntry(entry, Anchor);
  const second = renderEntry(entry, Anchor);
  assert.equal(first, second);

  const rendered = await first;
  assert.deepEqual(rendered.headings, [{ depth: 2, slug: "section", text: "Section" }]);
  assert.equal(rendered.hasMath, false);
});

test("renderEntry keeps entries apart", async () => {
  const withMath = article("en/Math", "Inline $x^2$.");
  const without = article("en/Plain", "Plain prose.");
  const [math, plain] = await Promise.all([
    renderEntry(withMath, Anchor),
    renderEntry(without, Anchor),
  ]);
  assert.equal(math.hasMath, true);
  assert.equal(plain.hasMath, false);
});

test("renderEntry resolves a translation's images in its asset directory", async () => {
  const entry: PageEntry = {
    ...article("de/Bear", "![kuma](kuma.png)"),
    filePath: "md-translations/de/Bear.md",
    assetDir: "en",
  };
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (message: string) => warnings.push(message);
  try {
    await renderEntry(entry, Anchor);
  } finally {
    console.warn = originalWarn;
  }
  // The missing image warns from the original's directory under data/md,
  // never from a md-translations path inside it.
  assert.equal(warnings.length, 1);
  assert.ok(warnings[0]?.includes(path.join(mdDir, "en")), warnings[0]);
  assert.ok(!warnings[0]?.includes("md-translations"), warnings[0]);
});
