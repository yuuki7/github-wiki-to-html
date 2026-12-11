import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { tocItems } from "../../../src/pipeline/toc.ts";
import type { Heading } from "../../../src/pipeline/markdown.ts";

// Properties of the contents list, over generated heading
// lists: the examples in toc.test.ts pin the spellings;
// these pin the selection itself — the output is exactly
// the headings the rule admits (depths two to four, the
// footnotes heading never), in the order they were given,
// each carrying its own text and depth under a fragment
// href — nothing invented, nothing reordered, nothing
// else dropped.

const headingArb = fc.record({
  depth: fc.integer({ min: 0, max: 7 }),
  slug: fc.oneof(
    fc.constant("footnote-label"),
    fc.string({ maxLength: 12 }).filter((s) => !s.includes("#")),
  ),
  text: fc.string({ maxLength: 20 }),
});

const admitted = (heading: Heading): boolean =>
  heading.depth >= 2 && heading.depth <= 4 && heading.slug !== "footnote-label";

test("the contents list is the admitted headings, in order, as fragment links", () => {
  fc.assert(
    fc.property(fc.array(headingArb, { maxLength: 30 }), (headings) => {
      const items = tocItems(headings);
      const expected = headings.filter(admitted);
      assert.equal(items.length, expected.length);
      for (const [index, item] of items.entries()) {
        const source = expected[index]!;
        assert.equal(item.href, `#${source.slug}`);
        assert.equal(item.text, source.text);
        assert.equal(item.depth, source.depth);
        assert.ok(admitted({ ...source, slug: item.href.slice(1) }));
      }
    }),
  );
});

test("no heading outside the admitted depths or the footnotes heading ever appears", () => {
  fc.assert(
    fc.property(fc.array(headingArb, { maxLength: 30 }), (headings) => {
      for (const item of tocItems(headings)) {
        assert.ok(item.depth >= 2 && item.depth <= 4, `depth ${item.depth}`);
        assert.notEqual(item.href, "#footnote-label");
        assert.ok(item.href.startsWith("#"));
      }
    }),
  );
});
