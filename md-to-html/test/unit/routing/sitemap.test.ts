import assert from "node:assert/strict";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";
import { readEntries } from "../../../src/pipeline/content.ts";
import { type Route, buildRouteTable, servedPaths } from "../../../src/routing/routes.ts";
import type { ArticleEntry } from "../../../src/pipeline/content.ts";
import type { SiteConfig } from "../../../src/site-config.ts";
import { site, siteConfig } from "../../../src/site-config.ts";
import { buildSitemap } from "../../../src/routing/sitemap.ts";

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "md");

test("every sitemap URL and alternate resolves to a served path in the route table", () => {
  const entries = readEntries(fixturesDir);
  const table = buildRouteTable(entries, siteConfig);
  const served = new Set(
    servedPaths(table, siteConfig).map(
      (segments) => `/${segments.map(encodeURIComponent).join("/")}`,
    ),
  );
  const baseUrl = site.url;

  const items = buildSitemap(table, siteConfig);
  assert.ok(items.length >= 2);

  for (const item of items) {
    const { pathname } = new URL(item.url);
    assert.ok(served.has(pathname), `sitemap url ${item.url} not in servedPaths`);
    assert.ok(item.url.startsWith(baseUrl));

    const languages = item.alternates?.languages;
    assert.ok(languages);
    for (const [lang, href] of Object.entries(languages)) {
      assert.ok(href, `alternate ${lang} missing href`);
      const altPath = new URL(href).pathname;
      assert.ok(served.has(altPath), `alternate ${lang} (${href}) not in servedPaths`);
    }
  }
});

const articleEntry = (
  slug: string,
  language: string,
  translation: boolean,
  modified: string,
): ArticleEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  assetDir: language,
  body: "",
  data: {
    type: "article",
    title: slug,
    slug,
    author: "Fixture",
    creation_date: "2026-01-01T00:00:00Z",
    modified_date: modified,
    language,
    ...(translation ? { translation: true } : {}),
  },
});

const fabricatedConfig: SiteConfig = {
  name: "Fixture",
  defaultLanguage: "en",
  supportedLanguages: ["en", "de", "ja"],
};

const fabricatedTable = (routes: [string, Route][]): ReadonlyMap<string, Route> => new Map(routes);

test("the sitemap's first entry is the default home, with every home as alternates", () => {
  const table = fabricatedTable([
    ["", { type: "home", lang: "en" }],
    ["de", { type: "home", lang: "de" }],
  ]);
  const items = buildSitemap(table, fabricatedConfig);
  assert.equal(items.length, 1);
  const home = items[0]!;
  assert.equal(new URL(home.url).pathname, "/");
  assert.deepEqual(home.alternates?.languages, {
    en: site.url,
    de: `${site.url}/de`,
    "x-default": site.url,
  });
});

test("article groups are ordered by modified date, newest first, slug breaking ties", () => {
  const table = fabricatedTable([
    ["", { type: "home", lang: "en" }],
    [
      "Beta",
      {
        type: "article",
        lang: "en",
        entry: articleEntry("Beta", "en", false, "2026-02-01T00:00:00Z"),
      },
    ],
    [
      "Alpha",
      {
        type: "article",
        lang: "en",
        entry: articleEntry("Alpha", "en", false, "2026-02-01T00:00:00Z"),
      },
    ],
    [
      "Newest",
      {
        type: "article",
        lang: "en",
        entry: articleEntry("Newest", "en", false, "2026-03-01T00:00:00Z"),
      },
    ],
  ]);
  const items = buildSitemap(table, fabricatedConfig);
  assert.deepEqual(
    items.slice(1).map((item) => new URL(item.url).pathname),
    ["/Newest", "/Alpha", "/Beta"],
  );
  assert.equal(items[1]!.lastModified, "2026-03-01T00:00:00Z");
});

test("an article's base is its original version, and alternates follow the declared language order", () => {
  const table = fabricatedTable([
    ["", { type: "home", lang: "en" }],
    // The translation is met first in the table; the base
    // must still be the original, and the alternates must
    // come out in supportedLanguages order, not table order.
    [
      "ja/Page",
      {
        type: "article",
        lang: "ja",
        entry: articleEntry("Page", "ja", true, "2026-02-01T00:00:00Z"),
      },
    ],
    [
      "Page",
      {
        type: "article",
        lang: "en",
        entry: articleEntry("Page", "en", false, "2026-01-01T00:00:00Z"),
      },
    ],
    [
      "de/Page",
      {
        type: "article",
        lang: "de",
        entry: articleEntry("Page", "de", true, "2026-02-01T00:00:00Z"),
      },
    ],
  ]);
  const items = buildSitemap(table, fabricatedConfig);
  const page = items.find((item) => new URL(item.url).pathname === "/Page")!;
  assert.ok(page);
  assert.equal(page.lastModified, "2026-01-01T00:00:00Z");
  const languages = page.alternates?.languages;
  assert.ok(languages);
  assert.deepEqual(Object.keys(languages), ["en", "de", "ja", "x-default"]);
  assert.equal(languages["x-default"], page.url);
});

test("an article with only a translation stands on that version", () => {
  const table = fabricatedTable([
    ["", { type: "home", lang: "en" }],
    [
      "ja/Only",
      {
        type: "article",
        lang: "ja",
        entry: articleEntry("Only", "ja", true, "2026-02-01T00:00:00Z"),
      },
    ],
  ]);
  const items = buildSitemap(table, fabricatedConfig);
  const only = items.find((item) => new URL(item.url).pathname === "/ja/Only")!;
  assert.ok(only);
  const onlyLanguages = only.alternates?.languages;
  assert.ok(onlyLanguages);
  assert.equal(onlyLanguages["x-default"], only.url);
});

test("sitemap excludes redirect stubs", () => {
  const entries = readEntries(fixturesDir);
  const table = buildRouteTable(entries, siteConfig);
  const items = buildSitemap(table, siteConfig);
  const urls = new Set(items.map((item) => new URL(item.url).pathname));

  for (const [routePath, route] of table) {
    if (
      route.type === "stub" ||
      (route.type === "article" && route.entry.data.type === "redirect")
    ) {
      const encoded = `/${routePath.split("/").filter(Boolean).map(encodeURIComponent).join("/")}`;
      assert.ok(!urls.has(encoded), `redirect path ${encoded} leaked into sitemap`);
    }
  }
});
