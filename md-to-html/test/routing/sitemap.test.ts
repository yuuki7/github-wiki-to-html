import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { readEntries } from "../../lib/pipeline/content.ts";
import { buildRouteTable, servedPaths } from "../../lib/routing/routes.ts";
import { site, siteConfig } from "../../lib/site-config.ts";
import { buildSitemap } from "../../lib/routing/sitemap.ts";

const fixturesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "fixtures",
  "md",
);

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
    const pathname = new URL(item.url).pathname;
    assert.ok(
      served.has(pathname),
      `sitemap url ${item.url} not in servedPaths`,
    );
    assert.ok(item.url.startsWith(baseUrl));

    const languages = item.alternates?.languages;
    assert.ok(languages);
    for (const [lang, href] of Object.entries(languages)) {
      assert.ok(href, `alternate ${lang} missing href`);
      const altPath = new URL(href).pathname;
      assert.ok(
        served.has(altPath),
        `alternate ${lang} (${href}) not in servedPaths`,
      );
    }
  }
});

test("sitemap excludes redirect stubs", () => {
  const entries = readEntries(fixturesDir);
  const table = buildRouteTable(entries, siteConfig);
  const items = buildSitemap(table, siteConfig);
  const urls = new Set(items.map((item) => new URL(item.url).pathname));

  for (const [routePath, route] of table) {
    if (
      route.type === "stub" ||
      (route.type === "article" && route.entry.data.kind === "redirect")
    ) {
      const encoded = `/${routePath.split("/").filter(Boolean).map(encodeURIComponent).join("/")}`;
      assert.ok(
        !urls.has(encoded),
        `redirect path ${encoded} leaked into sitemap`,
      );
    }
  }
});
