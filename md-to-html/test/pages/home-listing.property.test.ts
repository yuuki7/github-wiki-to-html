import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { homeListing } from "../../lib/pages/home-listing.ts";
import { pageHref } from "../../lib/routing/urls.ts";
import type { ArticleEntry, PageEntry } from "../../lib/types.ts";

// The home listing's properties, over generated entry
// lists: it lists exactly the language's listed articles
// — nothing else, nothing missing — newest first, each
// under the href the URL builders give it.

const dates = [
  "2025-12-31T23:59:59Z",
  "2026-01-01T00:00:00Z",
  "2026-01-01T00:00:01Z",
  "2026-02-01T00:00:00Z",
];

const generated = fc
  .array(
    fc.record({
      language: fc.constantFrom("en", "ja"),
      listed: fc.constantFrom(true, false, undefined),
      translation: fc.boolean(),
      date: fc.constantFrom(...dates),
    }),
    { maxLength: 12 },
  )
  .map((specs) =>
    specs.map((spec, i): PageEntry => ({
      id: `${spec.language}/Page-${i}`,
      filePath: `${spec.language}/Page-${i}.md`,
      body: "",
      data: {
        kind: "article",
        title: `Page ${i}`,
        slug: `Page-${i}`,
        author: "Fixture",
        creation_date: spec.date,
        modified_date: spec.date,
        language: spec.language,
        ...(spec.translation ? { translation: true } : {}),
        ...(spec.listed === undefined ? {} : { listed: spec.listed }),
      },
    })),
  );

test("the listing is exactly the language's listed articles, newest first", () => {
  fc.assert(
    fc.property(generated, fc.constantFrom("en", "ja"), (entries, lang) => {
      const { listedPages } = homeListing(entries, lang);
      const expected = entries.filter(
        (entry): entry is ArticleEntry =>
          entry.data.kind === "article" &&
          entry.data.language === lang &&
          (entry.data.listed ?? true),
      );
      // Exactly those pages, each under its own href.
      assert.deepEqual(
        listedPages.map((page) => page.title).sort(),
        expected.map((entry) => entry.data.title).sort(),
      );
      for (const page of listedPages) {
        const entry = expected.find((e) => e.data.title === page.title)!;
        assert.equal(
          page.href,
          pageHref(lang, entry.data.slug, entry.data.translation ?? false),
        );
      }
      // Newest first: the creation dates never rise.
      const listedDates = listedPages.map(
        (page) =>
          expected.find((e) => e.data.title === page.title)!.data.creation_date,
      );
      for (let i = 1; i < listedDates.length; i += 1) {
        assert.ok(
          Temporal.Instant.compare(listedDates[i - 1]!, listedDates[i]!) >= 0,
        );
      }
    }),
  );
});
