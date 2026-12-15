// The content layer over the fixture corpus: which files the reader
// takes, in what order, what it hands over, and how a special page is
// chosen — with no generated content behind it.

import assert from "node:assert/strict";
import { test } from "vitest";
import { fileURLToPath } from "node:url";
import { readEntries, specialPage } from "../../../src/pipeline/content.ts";
import type { PageData, PageEntry } from "../../../src/pipeline/content.ts";

const fixtureDir = (name: string): string =>
  fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));

test("readEntries reads every Markdown file, in path order, and nothing else", () => {
  const entries = readEntries(fixtureDir("md"));
  assert.deepEqual(
    entries.map((entry) => entry.filePath),
    ["en/Hello.md", "en/Home.md", "en/Old-hello.md", "ja/Hello.md"],
  );
  assert.deepEqual(
    entries.map((entry) => entry.id),
    ["en/Hello", "en/Home", "en/Old-hello", "ja/Hello"],
  );
  // Images resolve beside each original, in its language directory.
  assert.deepEqual(
    entries.map((entry) => entry.assetDir),
    ["en", "en", "en", "ja"],
  );
});

test("readEntries validates front matter and carries the body", () => {
  const entries = readEntries(fixtureDir("md"));
  const hello = entries.find((entry) => entry.id === "en/Hello");
  assert.ok(hello);
  assert.equal(hello.data.type, "article");
  assert.equal(hello.data.type === "article" ? hello.data.title : null, "Hello");
  // A YAML date arrives as a Date and is written in the
  // project's one form; a quoted string passes as written.
  assert.equal(
    hello.data.type === "article" ? hello.data.creation_date : null,
    "2025-01-01T00:00:00Z",
  );
  assert.equal(
    hello.data.type === "article" ? hello.data.modified_date : null,
    "2025-01-02T03:04:05Z",
  );
  assert.match(hello.body, /Hello, fixture\./u);

  const translation = entries.find((entry) => entry.id === "ja/Hello");
  assert.equal(translation?.data.type === "article" ? translation.data.translation : null, true);
  assert.equal(
    translation?.data.type === "article" ? translation.data.original_language : null,
    "en",
  );
});

test("readEntries refuses invalid front matter, naming the file", () => {
  assert.throws(
    () => readEntries(fixtureDir("md-invalid")),
    /en\/Broken\.md: invalid front matter: title:/u,
  );
});

test("specialPage prefers the asked language, then the fallback", () => {
  const special = (slug: string, language: string): PageEntry => ({
    id: `${language}/${slug}`,
    filePath: `${language}/${slug}.md`,
    assetDir: language,
    data: { type: "special", title: slug, slug, language },
    body: "",
  });
  const entries = [special("_Footer", "en"), special("_Footer", "ja")];
  assert.equal(specialPage(entries, "_Footer", "ja", "en")?.id, "ja/_Footer");
  assert.equal(specialPage(entries, "_Footer", "de", "en")?.id, "en/_Footer");
  assert.equal(specialPage(entries, "_Missing", "ja", "en"), undefined);
});

test("readEntries reads a languageless article as the site's language, and interprets codes", () => {
  const config = {
    name: "Fixture",
    defaultLanguage: "ja",
    supportedLanguages: ["en", "ja", "zh", "zh-hant"],
  };
  const entries = readEntries(fixtureDir("md-interpreted"), config);
  const languageOf = (slug: string) =>
    entries.find((entry) => entry.data.slug === slug)?.data.language;
  // No language recorded: the site's language stands in.
  assert.equal(languageOf("No-language"), "ja");
  // A region variant collapses; a bare zh is read from the body's script.
  assert.equal(languageOf("Region"), "en");
  assert.equal(languageOf("Chinese"), "zh-hant");
  assert.equal(languageOf("_Footer"), "ja");
  // A languageless special stays languageless: no language's original.
  assert.equal(languageOf("Home"), undefined);
});

test("specialPage treats an unpublished special as absent", () => {
  const special = (slug: string, language: string, label?: PageData["label"]): PageEntry => ({
    id: `${language}/${slug}`,
    filePath: `${language}/${slug}.md`,
    assetDir: language,
    data: {
      type: "special",
      title: slug,
      slug,
      language,
      ...(label === undefined ? {} : { label }),
    },
    body: "",
  });
  const entries = [special("_Footer", "en"), special("_Footer", "ja", "unpublished")];
  assert.equal(specialPage(entries, "_Footer", "ja", "en")?.id, "en/_Footer");
  assert.equal(
    specialPage([special("_Footer", "ja", "unpublished")], "_Footer", "ja", "en"),
    undefined,
  );
  // Unlisted is still served; only the lists drop it.
  const unlisted = [special("_Footer", "ja", "unlisted")];
  assert.equal(specialPage(unlisted, "_Footer", "ja", "en")?.id, "ja/_Footer");
});
