import assert from "node:assert/strict";
import { test } from "vitest";
import { buildHomePageData } from "../../../src/page-data/home-page-data.ts";
import { getUiStrings } from "../../../src/i18n/ui.ts";
import { absoluteUrl, homeHref } from "../../../src/routing/urls.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";
import type { WikiArticleData } from "@wikinder/github-wiki/schema";

// The home page's model over a fixture collection: the listing, the
// alternates and the rendered home and footer, with no generated
// content behind it.

const article = (id: string, extra: Partial<WikiArticleData> = {}): PageEntry => {
  const name = id.split("/")[1] ?? id;
  const data: WikiArticleData = {
    type: "article",
    title: name,
    slug: name,
    author: "yuuki",
    creation_date: "2025-01-01T00:00:00Z",
    modified_date: "2025-01-01T00:00:00Z",
    language: "en",
    ...extra,
  };
  return { id, filePath: `${id}.md`, data, body: "Body." };
};

const home = (language: string, body: string): PageEntry => ({
  id: `${language}/Home`,
  filePath: `${language}/Home.md`,
  data: { type: "special", title: "Home", slug: "Home", language },
  body,
});

const footer = (language: string, body: string): PageEntry => ({
  id: `${language}/_Footer`,
  filePath: `${language}/_Footer.md`,
  data: { type: "special", title: "Footer", slug: "_Footer", language },
  body,
});

const older = article("en/Older", { creation_date: "2024-01-01T00:00:00Z" });
const newer = article("en/Newer", { creation_date: "2025-02-01T00:00:00Z" });
const hidden = article("en/Hidden", { listed: false });
const japanese = article("ja/Japanese", { language: "ja", title: "Japanese" });

const entries = [
  older,
  newer,
  hidden,
  japanese,
  home("en", "Home body"),
  footer("en", "The footer."),
];

test("the home page model lists the language's listed articles, newest first", async () => {
  const data = await buildHomePageData(entries, "en");
  assert.deepEqual(
    data.listedPages.map((page) => page.title),
    ["Newer", "Older"],
  );
  assert.equal(data.ui.contents, getUiStrings("en").contents);
});

test("the home page model declares its URL, its alternates and its default", async () => {
  const data = await buildHomePageData(entries, "en");
  assert.equal(data.canonical, absoluteUrl(homeHref("en")));
  assert.equal(data.xDefaultHref, absoluteUrl(homeHref("en")));
  assert.deepEqual(
    data.languageLinks.map((link) => link.language),
    ["ar", "de", "en", "ja", "zh", "zh-hant"],
  );
});

test("the home page model renders the language's home and footer", async () => {
  const data = await buildHomePageData(entries, "en");
  assert.notEqual(data.body, undefined);
  assert.equal(data.hasMath, false);
  assert.equal(data.footer.editHref.endsWith("/Home"), true);
  assert.equal(data.footer.editLabel, getUiStrings("en").editPage);
  assert.notEqual(data.footer.body, undefined);
});

test("a translated home names the original language in its edit label", async () => {
  const data = await buildHomePageData([...entries, home("ja", "ホーム")], "ja");
  assert.notEqual(data.footer.editLabel, getUiStrings("ja").editPage);
});
