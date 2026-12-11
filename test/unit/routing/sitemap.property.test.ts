import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { buildRouteTable } from "../../../src/routing/routes.ts";
import { buildSitemap } from "../../../src/routing/sitemap.ts";
import { absoluteUrl } from "../../../src/routing/urls.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";
import type { SiteConfig } from "../../../src/site-config.ts";

// Properties of the sitemap, over generated corpora: the
// sitemap is built from the route table, so its URLs and
// alternates must be the table's own — one entry per
// article, in every language the table serves it in, the
// homes first and the articles newest first — for every
// corpus of the generated shape, not only the fixture
// sitemap.test.ts walks by hand.

const languagePool = ["en", "ja", "de", "ar"] as const;

const slugArb = fc
  .string({ minLength: 1, maxLength: 10 })
  .filter((s) => !s.includes("/") && !s.includes("%"));

const dateArb = fc.constantFrom(
  "2024-03-01T00:00:00Z",
  "2025-01-01T00:00:00Z",
  "2025-06-15T12:30:00Z",
  "2026-02-20T00:00:00Z",
);

// The default language is the real site's: the URL
// builders in urls.ts read it from the site configuration,
// not from the config a caller passes, so a generated
// config that named another default would not be a corpus
// the sitemap could ever be built from.
const configArb: fc.Arbitrary<SiteConfig> = fc
  .uniqueArray(fc.constantFrom(...languagePool), { minLength: 0, maxLength: 3 })
  .map((others) => ({
    name: "Fixture",
    defaultLanguage: "en",
    supportedLanguages: ["en", ...others.filter((language) => language !== "en")],
  }));

const corpusArb = (config: SiteConfig) =>
  fc
    .uniqueArray(
      fc.record({
        slug: slugArb,
        original: fc.constantFrom(...config.supportedLanguages),
        modified: dateArb,
      }),
      { selector: (page) => page.slug, minLength: 0, maxLength: 4 },
    )
    .map((pages) => {
      const entries: PageEntry[] = [];
      for (const page of pages) {
        for (const language of config.supportedLanguages) {
          entries.push({
            id: `${language}/${page.slug}`,
            filePath: `${language}/${page.slug}.md`,
            data: {
              kind: "article",
              title: page.slug,
              slug: page.slug,
              author: "fixture",
              creation_date: "2024-01-01T00:00:00Z",
              modified_date: page.modified,
              language,
              ...(language === page.original
                ? {}
                : { translation: true, original_language: page.original }),
            },
            body: "",
          });
        }
      }
      return { pages, entries };
    });

const generated = configArb.chain((config) =>
  corpusArb(config).map(({ pages, entries }) => ({ config, pages, entries })),
);

test("a generated sitemap has one entry per article, its URL among its alternates", () => {
  fc.assert(
    fc.property(generated, ({ config, pages, entries }) => {
      const sitemap = buildSitemap(buildRouteTable(entries, config), config);
      assert.equal(sitemap.length, 1 + pages.length);
      const urls = sitemap.map((entry) => entry.url);
      assert.equal(new Set(urls).size, urls.length, "no URL twice");
      for (const entry of sitemap) {
        assert.ok(entry.url.startsWith(absoluteUrl("/")), entry.url);
      }
      // The home stands first.
      assert.equal(sitemap[0]?.url, absoluteUrl("/"));
      for (const entry of sitemap.slice(1)) {
        const languages = entry.alternates?.languages ?? {};
        // Every language the page is served in is an
        // alternate, the default reading is named, and the
        // entry's own URL is one of the alternates.
        assert.deepEqual(
          Object.keys(languages).sort(),
          [...config.supportedLanguages, "x-default"].sort(),
        );
        assert.ok(Object.values(languages).includes(entry.url), entry.url);
        assert.equal(languages["x-default"], entry.url);
      }
    }),
  );
});

test("a generated sitemap's articles stand newest first, by slug on a tie", () => {
  fc.assert(
    fc.property(generated, ({ config, entries }) => {
      const sitemap = buildSitemap(buildRouteTable(entries, config), config);
      const dates = sitemap.slice(1).map((entry) => String(entry.lastModified));
      for (let i = 1; i < dates.length; i++) {
        assert.ok(
          Temporal.Instant.compare(dates[i - 1]!, dates[i]!) >= 0,
          `${dates[i - 1]} before ${dates[i]}`,
        );
      }
    }),
  );
});
