import assert from "node:assert/strict";
import { createElement } from "react";
import { test } from "vitest";
import { renderEntry } from "../../../src/pipeline/render-entry.ts";
import type { AnchorProps } from "../../../src/pipeline/render-article.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";

// A stand-in for the site's link component: the pipeline only
// hands anchors to it, and the unit tests render no DOM.
const Anchor = ({ href, children }: AnchorProps) => createElement("a", { href }, children);

const article = (id: string, body: string): PageEntry => ({
  id,
  filePath: `${id}.md`,
  data: {
    kind: "article",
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
