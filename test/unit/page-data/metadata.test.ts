import assert from "node:assert/strict";
import { test } from "vitest";
import site from "../../../data/site.json" with { type: "json" };
import { absoluteUrl } from "../../../src/routing/urls.ts";
import { articleJsonLd } from "../../../src/page-data/article-metadata.ts";
import { homeJsonLd } from "../../../src/page-data/home-metadata.ts";
import { buildMetadata, licenseHref } from "../../../src/page-data/metadata-shared.ts";
import { metadataForView } from "../../../src/page-data/route-metadata.ts";

test("buildMetadata with a title alone declares the fixed parts", () => {
  const metadata = buildMetadata({ title: "Example" });
  assert.equal(metadata.title, "Example");
  assert.deepEqual(metadata.authors, [{ name: site.name }]);
  assert.deepEqual(metadata.formatDetection, { telephone: false });
  assert.deepEqual(metadata.icons, {
    icon: { url: "/assets/images/icon.jpg", type: "image/jpeg" },
  });
  assert.deepEqual(metadata.other, { "color-scheme": "light dark" });
  // No alternates were given, so no languages and no
  // canonical are declared; and with no canonical there
  // is no Open Graph or Twitter card.
  assert.deepEqual(metadata.alternates, {});
  assert.equal(metadata.openGraph, undefined);
  assert.equal(metadata.twitter, undefined);
});

test("buildMetadata makes the alternates absolute and adds x-default", () => {
  const metadata = buildMetadata({
    title: "Example",
    alternates: [
      { language: "en", href: "/Example" },
      { language: "ja", href: "/ja/Example" },
    ],
    xDefaultHref: absoluteUrl("/Example"),
  });
  assert.deepEqual(metadata.alternates?.languages, {
    en: `${site.url}/Example`,
    ja: `${site.url}/ja/Example`,
    "x-default": `${site.url}/Example`,
  });
});

test("the Open Graph card needs both a type and a canonical URL", () => {
  const canonicalOnly = buildMetadata({
    title: "Example",
    canonical: `${site.url}/Example`,
  });
  assert.equal(canonicalOnly.alternates?.canonical, `${site.url}/Example`);
  assert.equal(canonicalOnly.openGraph, undefined);

  const typeOnly = buildMetadata({ title: "Example", ogType: "website" });
  assert.equal(typeOnly.openGraph, undefined);
});

test("an article's card carries its dates and author", () => {
  const metadata = buildMetadata({
    title: "Example",
    canonical: `${site.url}/Example`,
    ogType: "article",
    meta: {
      author: "yuuki",
      creationDate: "2025-01-01T00:00:00Z",
      modifiedDate: "2025-01-02T00:00:00Z",
    },
  });
  assert.deepEqual(metadata.authors, [{ name: "yuuki" }]);
  const graph = metadata.openGraph;
  assert.equal(graph && "type" in graph ? graph.type : null, "article");
  assert.equal(
    graph && "publishedTime" in graph ? graph.publishedTime : null,
    "2025-01-01T00:00:00Z",
  );
  assert.equal(
    graph && "modifiedTime" in graph ? graph.modifiedTime : null,
    "2025-01-02T00:00:00Z",
  );
  assert.deepEqual(graph && "authors" in graph ? graph.authors : null, ["yuuki"]);
  assert.deepEqual(metadata.twitter, {
    card: "summary",
    images: [`${site.url}/assets/images/icon.jpg`],
  });
});

test("an article never modified has no modifiedTime", () => {
  const metadata = buildMetadata({
    title: "Example",
    canonical: `${site.url}/Example`,
    ogType: "article",
    meta: { author: "yuuki", creationDate: "2025-01-01T00:00:00Z" },
  });
  const graph = metadata.openGraph;
  assert.ok(graph);
  assert.equal("modifiedTime" in graph, false);
});

test("homeJsonLd declares a WebSite for the home page", () => {
  const text = homeJsonLd(absoluteUrl("/"));
  const data = JSON.parse(text) as Record<string, unknown>;
  assert.equal(data["@type"], "WebSite");
  assert.equal(data["url"], absoluteUrl("/"));
  assert.equal(data["license"], licenseHref);
});

test("articleJsonLd declares an Article for an article page", () => {
  const text = articleJsonLd({
    title: "Example",
    language: "ja",
    canonical: absoluteUrl("/Example"),
    meta: { author: "yuuki", creationDate: "2025-01-01T00:00:00Z" },
  });
  const data = JSON.parse(text) as Record<string, unknown>;
  assert.equal(data["@type"], "Article");
  assert.equal(data["headline"], "Example");
  assert.equal(data["inLanguage"], "ja");
  assert.equal(data["datePublished"], "2025-01-01T00:00:00Z");
  assert.equal("dateModified" in data, false);
});

test("articleJsonLd escapes a literal < so a title cannot close the script", () => {
  const text = articleJsonLd({
    title: "a </script> b",
    language: "en",
    canonical: absoluteUrl("/Example"),
    meta: { author: "yuuki", creationDate: "2025-01-01T00:00:00Z" },
  });
  assert.ok(!text.includes("</script>"));
  const data = JSON.parse(text) as Record<string, unknown>;
  assert.equal(data["headline"], "a </script> b");
});

test("a redirect stub's metadata is its title, canonical target and noindex", () => {
  const metadata = metadataForView({
    kind: "stub",
    language: "ja",
    title: "Old name",
    targetHref: "/ja/New-name",
  });
  assert.equal(metadata.title, "Old name");
  assert.deepEqual(metadata.alternates?.canonical, absoluteUrl("/ja/New-name"));
  assert.deepEqual(metadata.robots, { index: false, follow: true });
  // The fixed head fields every page has, without Open Graph.
  assert.deepEqual(metadata.icons, {
    icon: { url: "/assets/images/icon.jpg", type: "image/jpeg" },
  });
  assert.equal(metadata.openGraph, undefined);
});

test("an old name's metadata is its redirect's", () => {
  const metadata = metadataForView({
    kind: "redirect",
    language: "en",
    entry: {
      id: "en/Old",
      filePath: "en/Old.md",
      data: { kind: "redirect", title: "Old", slug: "Old", target_slug: "New", language: "en" },
      body: "",
    },
    targetHref: "/New",
  });
  assert.equal(metadata.title, "Old");
  assert.deepEqual(metadata.alternates?.canonical, absoluteUrl("/New"));
  assert.deepEqual(metadata.robots, { index: false, follow: true });
});

test("the not-found page declares no metadata of its own", () => {
  assert.deepEqual(metadataForView({ kind: "notFound", language: "en" }), {});
});
