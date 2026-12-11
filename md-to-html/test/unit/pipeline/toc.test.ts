import assert from "node:assert/strict";
import { test } from "vitest";
import { tocItems } from "../../../src/pipeline/toc.ts";

test("tocItems includes h2-h4 headings and excludes h1, h5, h6, and footnote-label", () => {
  const result = tocItems([
    { depth: 1, slug: "title", text: "Title" },
    { depth: 2, slug: "intro", text: "Intro" },
    { depth: 3, slug: "details", text: "Details" },
    { depth: 4, slug: "deep", text: "Deep" },
    { depth: 5, slug: "too-deep", text: "Too Deep" },
    { depth: 2, slug: "footnote-label", text: "Footnotes" },
  ]);

  assert.deepEqual(result, [
    { href: "#intro", text: "Intro", depth: 2 },
    { href: "#details", text: "Details", depth: 3 },
    { href: "#deep", text: "Deep", depth: 4 },
  ]);
});

test("tocItems of no headings is empty, and the given order is kept", () => {
  assert.deepEqual(tocItems([]), []);
  const result = tocItems([
    { depth: 3, slug: "later", text: "Later" },
    { depth: 2, slug: "earlier", text: "Earlier" },
  ]);
  assert.deepEqual(
    result.map((item) => item.href),
    ["#later", "#earlier"],
  );
});

test("tocItems excludes the footnote label at any depth and keeps repeated slugs", () => {
  const result = tocItems([
    { depth: 3, slug: "footnote-label", text: "Footnotes" },
    { depth: 2, slug: "same", text: "One" },
    { depth: 2, slug: "same", text: "Two" },
  ]);
  assert.deepEqual(result, [
    { href: "#same", text: "One", depth: 2 },
    { href: "#same", text: "Two", depth: 2 },
  ]);
});
