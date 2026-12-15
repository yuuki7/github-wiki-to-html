// Route-table properties over generated corpora: the example fixture pins
// the scheme on one hand-built corpus; these pin it across generated
// complete pages, languages and redirects.

import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { pageHref } from "../../../src/routing/urls.ts";
import {
  type Route,
  buildRouteTable,
  getLanguagePaths,
  findRoute,
  servedPaths,
} from "../../../src/routing/routes.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";
import type { SiteConfig } from "../../../src/site-config.ts";

const languagePool = ["en", "ja", "de", "ar", "fr", "zh"] as const;

const encodable = fc.string().filter((s) => {
  try {
    encodeURIComponent(s);
    return true;
  } catch {
    return false;
  }
});

// Generated slugs stay one path segment: non-empty, no slash.
const slugArb = encodable.filter((s) => s.length > 0 && !s.includes("/"));

const configArb: fc.Arbitrary<SiteConfig> = fc
  .uniqueArray(fc.constantFrom(...languagePool), { minLength: 1, maxLength: 4 })
  .map((supportedLanguages) => ({
    name: "Fixture",
    defaultLanguage: supportedLanguages[0] ?? "en",
    supportedLanguages,
  }));

const article = (
  slug: string,
  language: string,
  extra: { translation?: boolean; original_language?: string } = {},
): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  assetDir: language,
  data: {
    type: "article",
    title: slug,
    slug,
    author: "fixture",
    creation_date: "2025-01-01T00:00:00Z",
    modified_date: "2025-01-01T00:00:00Z",
    language,
    ...extra,
  },
  body: "",
});

const redirectEntry = (slug: string, targetSlug: string, language: string): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  assetDir: language,
  data: {
    type: "redirect",
    title: slug,
    slug,
    target_slug: targetSlug,
    language,
  },
  body: "",
});

// A corpus of the scheme's own shape: each slug an original in one declared
// language, translated into every other, and redirects aimed at pages that
// exist — in declared or undeclared languages, with no specials generated.
const corpusArb = (config: SiteConfig) =>
  fc
    .uniqueArray(
      fc.record({
        slug: slugArb,
        original: fc.constantFrom(...config.supportedLanguages),
      }),
      { selector: (page) => page.slug, minLength: 0, maxLength: 4 },
    )
    .chain((pages) => {
      const pageSlugs = new Set(pages.map((page) => page.slug));
      const redirectsArb =
        pages.length === 0
          ? fc.constant([] as { slug: string; target: string; language: string }[])
          : fc.uniqueArray(
              fc.record({
                slug: slugArb.filter((slug) => !pageSlugs.has(slug)),
                target: fc.constantFrom(...pages.map((page) => page.slug)),
                language: fc.constantFrom(...languagePool),
              }),
              { selector: (entry) => entry.slug, minLength: 0, maxLength: 3 },
            );
      return redirectsArb.map((redirects) => {
        const entries: PageEntry[] = [];
        for (const page of pages) {
          for (const language of config.supportedLanguages) {
            entries.push(
              language === page.original
                ? article(page.slug, language)
                : article(page.slug, language, {
                    translation: true,
                    original_language: page.original,
                  }),
            );
          }
        }
        for (const entry of redirects) {
          entries.push(redirectEntry(entry.slug, entry.target, entry.language));
        }
        return entries;
      });
    });

const generated = configArb.chain((config) =>
  corpusArb(config).map((entries) => ({ config, entries })),
);

test("every route in a generated table resolves back to itself through findRoute", () => {
  fc.assert(
    fc.property(generated, ({ config, entries }) => {
      const table = buildRouteTable(entries, config);
      for (const [path, route] of table) {
        const segments = path === "" ? [] : path.split("/").map((s) => encodeURIComponent(s));
        assert.equal(findRoute(table, segments), route, path);
      }
    }),
  );
});

test("servedPaths is exactly the generated table's paths, each once", () => {
  fc.assert(
    fc.property(generated, ({ config, entries }) => {
      const table = buildRouteTable(entries, config);
      const served = servedPaths(table, config).map((segments) => segments.join("/"));
      assert.equal(new Set(served).size, served.length);
      assert.deepEqual([...served].sort(), [...table.keys()].sort());
    }),
  );
});

test("getLanguagePaths partitions a generated table by language", () => {
  fc.assert(
    fc.property(generated, ({ config, entries }) => {
      const table = buildRouteTable(entries, config);
      const all = config.supportedLanguages.flatMap((language) =>
        getLanguagePaths(table, language).map((segments) => segments.join("/")),
      );
      assert.equal(all.length, table.size);
      assert.deepEqual([...all].sort(), [...table.keys()].sort());
    }),
  );
});

test("in a generated table, two-segment routes carry their first segment's language", () => {
  fc.assert(
    fc.property(generated, ({ config, entries }) => {
      const table = buildRouteTable(entries, config);
      for (const [path, route] of table) {
        const segments = path === "" ? [] : path.split("/");
        if (segments.length === 2) {
          assert.equal(route.lang, segments[0], path);
        }
        if (route.type === "article") {
          assert.equal(segments[segments.length - 1], route.entry.data.slug, path);
        }
        if (route.type === "stub") {
          assert.ok(route.redirectTo.startsWith("/"), path);
          assert.notEqual(route.redirectTo, `/${path}`, path);
        }
      }
    }),
  );
});

test("every declared language has its home, and the default's code redirects to the root", () => {
  fc.assert(
    fc.property(generated, ({ config, entries }) => {
      const table = buildRouteTable(entries, config);
      for (const language of config.supportedLanguages) {
        const route: Route | undefined =
          language === config.defaultLanguage ? findRoute(table, []) : findRoute(table, [language]);
        assert.deepEqual(route, { type: "home", lang: language });
      }
      const stub = findRoute(table, [config.defaultLanguage]);
      assert.equal(stub?.type, "stub");
      assert.equal(stub?.type === "stub" ? stub.redirectTo : null, "/");
      for (const entry of entries) {
        if (entry.data.type === "article" && !entry.data.translation) {
          const prefixed = findRoute(table, [
            entry.data.language,
            encodeURIComponent(entry.data.slug),
          ]);
          assert.equal(prefixed?.type, "stub", entry.filePath);
          assert.equal(
            prefixed?.type === "stub" ? prefixed.redirectTo : null,
            pageHref(entry.data.language, entry.data.slug),
            entry.filePath,
          );
        }
      }
    }),
  );
});
