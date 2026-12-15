// The translations directory becomes entries beside the originals: the
// original's metadata, the translation's language and title, and its links
// re-routed. The fixtures are built here; no data/md is read.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import type { ArticleData, PageEntry } from "../../../src/pipeline/content.ts";
import { readTranslations } from "../../../src/pipeline/translations.ts";

const article = (language: string, slug: string): PageEntry => {
  const data: ArticleData = {
    type: "article",
    title: slug,
    slug,
    author: "fixture",
    creation_date: "2025-01-01T00:00:00Z",
    modified_date: "2025-01-01T00:00:00Z",
    language,
  };
  return {
    id: `${language}/${slug}`,
    filePath: `${language}/${slug}.md`,
    assetDir: language,
    data,
    body: "",
  };
};

const special = (language: string, slug: string): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  assetDir: language,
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
      // Its images resolve in the original's directory, where the
      // converter copied the assets, not beside the translation file.
      assert.equal(translated.assetDir, "en");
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
    assert.equal(entries[0]?.assetDir, "en");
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

test("a translation directory named by a region variant is read as its language", () => {
  const declared = ["en", "ja", "zh", "zh-hant"];
  const mixed = [...originals, article("ja", "Sakura")];
  withTranslations({ "zh-TW/Bear.md": "熊。", "en-US/Sakura.md": "Cherry." }, (dir) => {
    const entries = readTranslations(dir, mixed, declared, "en");
    assert.deepEqual(entries.map((entry) => entry.id).sort(), ["en/Sakura", "zh-hant/Bear"]);
  });
});

// Originals in more than one language: a link to a page whose original is
// in the reading language goes to the root, never to a prefixed form that
// only a translation would serve.
test("links to an original in the reading language take no prefix", () => {
  const mixed = [article("en", "Bear"), article("ja", "Target"), special("en", "Home")];
  withTranslations(
    {
      "ja/Bear.md": "See [Target](/Target) and [Bear](/Bear).",
      "en/Target.md": "See [Bear](/Bear) and [Target](/Target).",
    },
    (dir) => {
      const entries = readTranslations(dir, mixed, languages, "en");
      const jaBear = entries.find((entry) => entry.id === "ja/Bear");
      assert.match(jaBear?.body ?? "", /\[Target\]\(\/Target\)/u);
      assert.match(jaBear?.body ?? "", /\[Bear\]\(\/ja\/Bear\)/u);
      const enTarget = entries.find((entry) => entry.id === "en/Target");
      assert.match(enTarget?.body ?? "", /\[Bear\]\(\/Bear\)/u);
      assert.match(enTarget?.body ?? "", /\[Target\]\(\/en\/Target\)/u);
    },
  );
});

test("a translation whose file name is decomposed (NFD) is found", () => {
  const composed = "Cañon";
  const decomposed = composed.normalize("NFD");
  assert.notEqual(decomposed, composed);
  withTranslations({ [`ja/${decomposed}.md`]: "翻訳。" }, (dir) => {
    const entries = readTranslations(dir, [article("en", composed)], languages, "en");
    assert.equal(entries[0]?.id, `ja/${composed}`);
  });
});

// Skipped for the prototype: the fixture needs a case-sensitive file
// system (zh-Hant/ beside zh-hant/, NFC beside NFD), which the Mac's
// APFS volume is not. Unskip when development is unified in Docker.
test.skip("two files for one translation are refused, however spelled", () => {
  const declared = ["en", "ja", "zh", "zh-hant"];
  // Directories that interpret to one language.
  withTranslations({ "zh-Hant/Bear.md": "熊。", "zh-hant/Bear.md": "熊。" }, (dir) => {
    assert.throws(() => readTranslations(dir, originals, declared, "en"), /duplicate translation/u);
  });
  // File names that normalize to one slug.
  const composed = "Cañon";
  withTranslations(
    { [`ja/${composed}.md`]: "翻訳。", [`ja/${composed.normalize("NFD")}.md`]: "翻訳。" },
    (dir) => {
      assert.throws(
        () => readTranslations(dir, [article("en", composed)], languages, "en"),
        /duplicate translation/u,
      );
    },
  );
});

test("a special translation with no original special is refused", () => {
  withTranslations({ "ja/Home.md": "ホーム。" }, (dir) => {
    assert.throws(
      () => readTranslations(dir, [article("en", "Bear")], languages, "en"),
      /has no original page/u,
    );
  });
});

test("a special translation inherits the original's label", () => {
  const unpublishedHome: PageEntry = {
    id: "en/Home",
    filePath: "en/Home.md",
    assetDir: "en",
    data: { type: "special", title: "Home", slug: "Home", language: "en", label: "unpublished" },
    body: "",
  };
  withTranslations({ "ja/Home.md": "ホーム。" }, (dir) => {
    const entries = readTranslations(dir, [unpublishedHome], languages, "en");
    assert.equal(entries[0]?.data.type, "special");
    assert.equal(entries[0]?.data.type === "special" ? entries[0].data.label : null, "unpublished");
  });
});

test("a slug shared by a redirect and an article translates the article", () => {
  const redirectEntry: PageEntry = {
    id: "en/Bear",
    filePath: "en/Bear-redirect.md",
    assetDir: "en",
    data: {
      type: "redirect",
      title: "Bear",
      slug: "Bear",
      target_slug: "Apple",
      language: "en",
    },
    body: "",
  };
  withTranslations({ "ja/Bear.md": "くま。" }, (dir) => {
    const entries = readTranslations(dir, [...originals, redirectEntry], languages, "en");
    assert.equal(entries[0]?.data.type, "article");
    assert.equal(entries[0]?.data.type === "article" ? entries[0].data.author : null, "fixture");
  });
});

test("links to an unpublished page take no translation prefix", () => {
  const draft: PageEntry = {
    ...article("en", "Draft"),
    data: { ...article("en", "Draft").data, label: "unpublished" } as ArticleData,
  };
  withTranslations({ "ja/Draft.md": "下書き。", "ja/Bear.md": "See [Draft](/Draft)." }, (dir) => {
    const entries = readTranslations(dir, [...originals, draft], languages, "en");
    const jaBear = entries.find((entry) => entry.id === "ja/Bear");
    assert.match(jaBear?.body ?? "", /\[Draft\]\(\/Draft\)/u);
  });
});
