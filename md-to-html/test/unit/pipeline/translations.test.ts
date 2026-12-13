import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import type { WikiArticleData } from "@wikinder/github-wiki/schema";
import type { PageEntry } from "../../../src/pipeline/content.ts";
import { readTranslations } from "../../../src/pipeline/translations.ts";

// The translations directory becomes entries beside the originals: the
// original's metadata, the translation's language and title, and its links
// re-routed. The fixtures are built here; no data/md is read.

const article = (language: string, slug: string): PageEntry => {
  const data: WikiArticleData = {
    type: "article",
    title: slug,
    slug,
    author: "fixture",
    creation_date: "2025-01-01T00:00:00Z",
    modified_date: "2025-01-01T00:00:00Z",
    language,
  };
  return { id: `${language}/${slug}`, filePath: `${language}/${slug}.md`, data, body: "" };
};

const special = (language: string, slug: string): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  data: { type: "special", title: slug, slug, language },
  body: "",
});

const withTranslations = (files: Record<string, string>, run: (dir: string) => void): void => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "translations-"));
  try {
    for (const [name, content] of Object.entries(files)) {
      const full = path.join(dir, name);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content);
    }
    run(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

const originals = [article("en", "Bear"), article("en", "Apple"), special("en", "Home")];
const languages = ["en", "ja"];

test("a translation becomes an entry beside its original", () => {
  withTranslations(
    { "ja/Bear.md": "---\ntitle: くま\n---\n\nSee [Bear](/Bear) and [Apple](/Apple)." },
    (dir) => {
      const entries = readTranslations(dir, originals, languages, "en");
      assert.equal(entries.length, 1);
      const translated = entries[0];
      assert.ok(translated);
      assert.equal(translated.id, "ja/Bear");
      assert.equal(translated.data.type, "article");
      if (translated.data.type !== "article") {
        return;
      }
      assert.equal(translated.data.title, "くま");
      assert.equal(translated.data.language, "ja");
      assert.equal(translated.data.original_language, "en");
      assert.equal(translated.data.translation, true);
      // The original's metadata is inherited.
      assert.equal(translated.data.author, "fixture");
      // Bear exists in ja, so its link is rerouted; Apple does not.
      assert.match(translated.body, /\[Bear\]\(\/ja\/Bear\)/u);
      assert.match(translated.body, /\[Apple\]\(\/Apple\)/u);
    },
  );
});

test("a translated special page is a special entry", () => {
  withTranslations({ "ja/Home.md": "ホーム。" }, (dir) => {
    const entries = readTranslations(dir, originals, languages, "en");
    assert.equal(entries[0]?.data.type, "special");
    assert.equal(entries[0]?.data.language, "ja");
  });
});

test("the title defaults to the slug's", () => {
  withTranslations({ "ja/Bear.md": "くま。" }, (dir) => {
    const translated = readTranslations(dir, originals, languages, "en")[0];
    assert.equal(translated?.data.title, "Bear");
  });
});

test("no directory given is no translations", () => {
  assert.deepEqual(readTranslations(null, originals, languages, "en"), []);
});

test("a named directory that is missing is refused", () => {
  assert.throws(
    () =>
      readTranslations(path.join(os.tmpdir(), "no-such-translations"), originals, languages, "en"),
    /translations directory not found/u,
  );
});

const refusals: { name: string; files: Record<string, string>; expected: RegExp }[] = [
  {
    name: "a language the site does not support",
    files: { "xx/Bear.md": "x" },
    expected: /names a language the site does not support/u,
  },
  {
    name: "a slug with no original",
    files: { "ja/Missing.md": "x" },
    expected: /has no original page/u,
  },
  {
    name: "the original's own language",
    files: { "en/Bear.md": "x" },
    expected: /same language as the original page/u,
  },
  {
    name: "a special restated in its own language",
    files: { "en/Home.md": "x" },
    expected: /restates a special page in its own language/u,
  },
];

for (const refusal of refusals) {
  test(`a translation is refused for ${refusal.name}`, () => {
    withTranslations(refusal.files, (dir) => {
      assert.throws(() => readTranslations(dir, originals, languages, "en"), refusal.expected);
    });
  });
}
