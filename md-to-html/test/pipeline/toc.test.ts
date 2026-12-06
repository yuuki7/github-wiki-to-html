import assert from "node:assert/strict";
import test from "node:test";
import { tocItems } from "../../lib/pipeline/toc.ts";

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
