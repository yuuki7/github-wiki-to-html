import assert from "node:assert/strict";
import { test } from "vitest";
import { articleRelations } from "../../../src/page-data/article-relations.ts";
import { homeListing } from "../../../src/page-data/home-listing.ts";
import { uiFor } from "../../../src/i18n/ui.ts";
import { footerData } from "../../../src/page-data/page-data-shared.ts";
import { site } from "../../../src/site-config.ts";
import { absoluteUrl } from "../../../src/routing/urls.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";

// The page data's pure cores over a fixture collection the
// test constructs: two originals and a translation, one
// unlisted article, the Home specials, and a redirect. The
// builders that render (src/page-data/home-page-data.ts and
// src/page-data/article-page-data.ts) are thin over these — the listing
// of a home page and the language relations of an article —
// so pinning these pins the data the pages are framed from,
// with no generated data/md behind it.

const entry = (id: string, data: PageEntry["data"]): PageEntry => ({
  id,
  filePath: `${id}.md`,
  data,
  body: "Body.",
});

const bearEn = entry("en/Bear", {
  kind: "article",
  title: "Bear",
  slug: "Bear",
  author: "yuuki",
  creation_date: "2025-02-01T00:00:00Z",
  modified_date: "2025-02-01T00:00:00Z",
  language: "en",
});
const bearJa = entry("ja/Bear", {
  kind: "article",
  title: "くま",
  slug: "Bear",
  author: "yuuki",
  creation_date: "2025-02-02T00:00:00Z",
  modified_date: "2025-02-02T00:00:00Z",
  language: "ja",
  original_language: "en",
  translation: true,
});
const appleEn = entry("en/Apple", {
  kind: "article",
  title: "Apple",
  slug: "Apple",
  author: "yuuki",
  creation_date: "2025-03-01T00:00:00Z",
  modified_date: "2025-03-01T00:00:00Z",
  language: "en",
});
const hiddenEn = entry("en/Hidden", {
  kind: "article",
  title: "Hidden",
  slug: "Hidden",
  author: "yuuki",
  creation_date: "2025-04-01T00:00:00Z",
  modified_date: "2025-04-01T00:00:00Z",
  language: "en",
  listed: false,
});
const homeEn = entry("en/Home", {
  kind: "special",
  title: "Home",
  slug: "Home",
  language: "en",
});
const homeJa = entry("ja/Home", {
  kind: "special",
  title: "ホーム",
  slug: "Home",
  language: "ja",
});
const oldBear = entry("en/Old-bear", {
  kind: "redirect",
  title: "Old bear",
  slug: "Old-bear",
  target_slug: "Bear",
  language: "en",
});

const entries: PageEntry[] = [bearEn, bearJa, appleEn, hiddenEn, homeEn, homeJa, oldBear];

test("the home listing names its language's listed articles, newest first", () => {
  const listing = homeListing(entries, "en");
  assert.deepEqual(
    listing.listedPages.map((page) => page.href),
    ["/Apple", "/Bear"],
  );
  assert.equal(listing.canonical, absoluteUrl("/"));
  assert.equal(listing.xDefaultHref, absoluteUrl("/"));
  assert.deepEqual(
    listing.languageLinks.map((link) => link.href),
    ["/ar", "/de", "/", "/ja", "/zh", "/zh-hant"],
  );
  assert.equal(listing.editLabel, uiFor("en").editPage);
});

test("a translation's home listing names only its own language, under its prefix", () => {
  const listing = homeListing(entries, "ja");
  assert.deepEqual(
    listing.listedPages.map((page) => page.href),
    ["/ja/Bear"],
  );
  assert.equal(listing.canonical, absoluteUrl("/ja"));
  // The edit link names the original's language: the label
  // is the "edit this page from ..." form, not the plain one.
  assert.notEqual(listing.editLabel, uiFor("ja").editPage);
});

test("an original's relations link every language's form of the page", () => {
  const relations = articleRelations(bearEn, entries, "en");
  assert.equal(relations.isRedirect, false);
  assert.equal(relations.isTranslation, false);
  assert.equal(relations.originalLanguage, "en");
  assert.equal(relations.targetHref, undefined);
  assert.deepEqual(
    relations.articleLinks.map((link) => link.href),
    ["/ar/Bear", "/de/Bear", "/Bear", "/ja/Bear", "/zh/Bear", "/zh-hant/Bear"],
  );
});

test("a translation's relations name its original language", () => {
  const relations = articleRelations(bearJa, entries, "ja");
  assert.equal(relations.isRedirect, false);
  assert.equal(relations.isTranslation, true);
  assert.equal(relations.originalLanguage, "en");
});

test("a redirect's relations are only its target, in the stub's language", () => {
  const relations = articleRelations(oldBear, entries, "en");
  assert.equal(relations.isRedirect, true);
  assert.equal(relations.targetHref, "/Bear");
  assert.deepEqual(relations.articleLinks, []);
});

test("the footer's edit link addresses the page on the wiki, escaped", async () => {
  const footer = await footerData([], "en", "A B", "Edit this page");
  assert.equal(footer.body, undefined);
  assert.equal(footer.editLabel, "Edit this page");
  assert.equal(footer.editHref, `${site.wikiUrl}/A%20B`);
});
