import assert from "node:assert/strict";
import { test } from "vitest";
import { buildArticlePageDataFull } from "../../../src/page-data/article-page-data.ts";
import { uiFor } from "../../../src/i18n/ui.ts";
import { absoluteUrl, pageHref } from "../../../src/routing/urls.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";
import type { ArticleData } from "../../../lib/github-wiki/schema.ts";

// The article page's model over a fixture collection, built by the
// same function the site uses: the data the head, the shell and the
// page are assembled from, pinned with no generated data/md behind
// it.

const article = (id: string, extra: Partial<ArticleData> = {}): PageEntry => {
  const name = id.split("/")[1] ?? id;
  const data: ArticleData = {
    kind: "article",
    title: name,
    slug: name,
    author: "yuuki",
    creation_date: "2025-01-01T00:00:00Z",
    modified_date: "2025-01-02T00:00:00Z",
    language: "en",
    ...extra,
  };
  return { id, filePath: `${id}.md`, data, body: "## A heading\n\nText." };
};

const original = article("en/Bear");
const translation = article("ja/Bear", {
  language: "ja",
  title: "くま",
  translation: true,
  original_language: "en",
});
const oldBear: PageEntry = {
  id: "en/Old-bear",
  filePath: "en/Old-bear.md",
  data: {
    kind: "redirect",
    title: "Old bear",
    slug: "Old-bear",
    target_slug: "Bear",
    language: "en",
  },
  body: "",
};
const entries = [original, translation, oldBear];

test("an article's model carries its URL, byline, headings and footer", async () => {
  const data = await buildArticlePageDataFull(original, entries, "en");
  assert.equal(data.isRedirect, false);
  if (data.isRedirect) {
    return;
  }
  assert.equal(data.canonical, absoluteUrl(pageHref("en", "Bear")));
  assert.equal(data.meta.author, "yuuki");
  assert.equal(data.meta.creationDate, "2025-01-01T00:00:00Z");
  assert.deepEqual(data.headings, [{ depth: 2, slug: "a-heading", text: "A heading" }]);
  assert.equal(data.hasMath, false);
  // The default version is the original, here the page itself.
  assert.equal(data.xDefaultHref, absoluteUrl(pageHref("en", "Bear")));
  assert.equal(data.footer.editHref.endsWith("/Bear"), true);
  assert.equal(data.footer.editLabel, uiFor("en").editPage);
});

test("a translation's model points at its original and names its language", async () => {
  const data = await buildArticlePageDataFull(translation, entries, "ja");
  assert.equal(data.isRedirect, false);
  if (data.isRedirect) {
    return;
  }
  assert.equal(data.canonical, absoluteUrl(pageHref("ja", "Bear", true)));
  assert.equal(data.xDefaultHref, absoluteUrl(pageHref("en", "Bear")));
  assert.deepEqual(data.meta.translation?.originalLanguage, "en");
  assert.equal(data.meta.translation?.originalHref, pageHref("en", "Bear"));
  // The edit label names the original's language.
  assert.notEqual(data.footer.editLabel, uiFor("ja").editPage);
});

test("a redirect's model is only the target it sends the reader to", async () => {
  const data = await buildArticlePageDataFull(oldBear, entries, "en");
  assert.deepEqual(data, { isRedirect: true, targetHref: "/Bear" });
});

test("a non-article, non-redirect entry is refused", async () => {
  const special: PageEntry = {
    id: "en/About",
    filePath: "en/About.md",
    data: { kind: "special", title: "About", slug: "About", language: "en" },
    body: "",
  };
  await assert.rejects(
    buildArticlePageDataFull(special, [special], "en"),
    /en\/About: non-article entry without a redirect target/u,
  );
});
