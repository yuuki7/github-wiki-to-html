import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { test } from "vitest";
import { Wiki } from "../../../lib/github-wiki/wiki.ts";

// The converter end to end, over a scratch git repository the test
// builds itself: real history through es-git, the META.md sync, the
// dialect rewriting and the output tree. No test wiki and no build
// behind it.

interface Scratch {
  dir: string;
  git: (...args: string[]) => void;
}

const scratch = (): Scratch => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-converter-"));
  const git = (...args: string[]): void => {
    execFileSync("git", args, {
      cwd: dir,
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: "2025-01-01T00:00:00Z",
        GIT_COMMITTER_DATE: "2025-01-01T00:00:00Z",
      },
    });
  };
  git("init", "-q");
  git("config", "user.name", "fixture");
  git("config", "user.email", "fixture@example.test");
  return { dir, git };
};

const write = (scratchDir: Scratch, name: string, content: string): void => {
  fs.writeFileSync(path.join(scratchDir.dir, name), content);
};

const commit = (scratchDir: Scratch, message: string): void => {
  scratchDir.git("add", "-A");
  scratchDir.git("commit", "-qm", message);
};

const walk = (dir: string, base = dir): string[] =>
  fs.readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return fs.statSync(full).isDirectory() ? walk(full, base) : [path.relative(base, full)];
  });

// A real build: the output tree on disk, and the wiki's side effects
// (META.md) left in the scratch repository.
const build = async (
  scratchDir: Scratch,
  options: Parameters<typeof Wiki.open>[1] = {},
): Promise<{ outputs: Map<string, string>; outDir: string }> => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
  const wiki = await Wiki.open(scratchDir.dir, options);
  wiki.build(outDir);
  const outputs = new Map<string, string>();
  for (const file of walk(outDir)) {
    outputs.set(file, fs.readFileSync(path.join(outDir, file), "utf8"));
  }
  return { outputs, outDir };
};

const remove = (dir: string): void => {
  fs.rmSync(dir, { recursive: true, force: true });
};

test("a wiki builds into Markdown with front matter, links resolved", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "The home [[Foo]].");
    write(scratchDir, "Foo.md", "See [[Bar]] and ![[kuma.png]].");
    write(scratchDir, "Bar.md", "Bar.");
    write(scratchDir, "kuma.png", "not really a png");
    commit(scratchDir, "initial");

    const { outputs, outDir } = await build(scratchDir, { siteLanguage: "en" });
    fs.rmSync(outDir, { recursive: true, force: true });
    const foo = outputs.get("en/Foo.md");
    assert.ok(foo);
    assert.match(foo, /^---\nkind: article\ntitle: Foo\nslug: Foo\n/mu);
    assert.match(foo, /creation_date: '2025-01-01T00:00:00Z'/u);
    assert.match(foo, /\[Bar\]\(<\/Bar>\)/u);
    assert.match(foo, /!\[kuma\]\(<kuma\.png>\)/u);
    // The special page, in the site's language, and the asset copy.
    assert.match(outputs.get("en/Home.md") ?? "", /kind: special\n(?:.*\n)*language: en/u);
    assert.equal(outputs.get("en/kuma.png"), "not really a png");
  } finally {
    remove(scratchDir.dir);
  }
});

test("a rename becomes a redirect row and a redirect page", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Old-name.md", "The old page.");
    commit(scratchDir, "initial");

    scratchDir.git("mv", "Old-name.md", "New-name.md");
    commit(scratchDir, "rename");

    const { outputs, outDir } = await build(scratchDir, { siteLanguage: "en" });
    fs.rmSync(outDir, { recursive: true, force: true });
    const meta = fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8");
    assert.match(meta, /\| \[\[Old name\]\] \|.*\| \[\[New name\]\] \|/u);
    const redirect = outputs.get("en/Old-name.md");
    assert.ok(redirect);
    assert.match(redirect, /kind: redirect/u);
    assert.match(redirect, /target_slug: New-name/u);
  } finally {
    remove(scratchDir.dir);
  }
});

test("a declared language set refuses a missing translation", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Foo.md", "Foo.");
    commit(scratchDir, "initial");

    await assert.rejects(
      build(scratchDir, { siteLanguage: "en", supportedLanguages: ["en", "ja"] }),
      /missing translations: Foo \(ja\), Home \(ja\)/u,
    );
  } finally {
    remove(scratchDir.dir);
  }
});

test("a translation directory names its languages, and is checked", async () => {
  const scratchDir = scratch();
  const translations = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-translations-"));
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Foo.md", "Foo.");
    commit(scratchDir, "initial");
    fs.mkdirSync(path.join(translations, "ja"));
    fs.writeFileSync(path.join(translations, "ja", "Foo.md"), "---\ntitle: フー\n---\n\n本文。");
    fs.writeFileSync(path.join(translations, "ja", "Home.md"), "ホーム。");

    const { outputs, outDir } = await build(scratchDir, {
      siteLanguage: "en",
      supportedLanguages: ["en", "ja"],
      translationsDir: translations,
    });
    fs.rmSync(outDir, { recursive: true, force: true });
    const translated = outputs.get("ja/Foo.md");
    assert.ok(translated);
    assert.match(translated, /title: フー/u);
    assert.match(translated, /original_language: en/u);
    assert.match(translated, /translation: true/u);
    assert.equal(outputs.has("ja/Bar.md"), false);
  } finally {
    remove(scratchDir.dir);
    remove(translations);
  }
});

test("special pages carry the site's language, and ungenerated pages are not written", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "_Footer.md", "Footer.");
    write(
      scratchDir,
      "META.md",
      "| Title | Author | Creation date | Modified date | Language | Redirect to |\n",
    );
    write(scratchDir, "Foo.md", "Foo.");
    commit(scratchDir, "initial");

    const { outputs, outDir } = await build(scratchDir, { siteLanguage: "en" });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.match(outputs.get("en/Home.md") ?? "", /kind: special/u);
    assert.match(outputs.get("en/Home.md") ?? "", /language: en/u);
    assert.match(outputs.get("en/_Footer.md") ?? "", /kind: special/u);
    assert.equal(outputs.has("en/META.md"), false);
  } finally {
    remove(scratchDir.dir);
  }
});

test("only root files are pages: a subdirectory blob is ignored", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Foo.md", "Foo.");
    fs.mkdirSync(path.join(scratchDir.dir, "sub"));
    write(scratchDir, "sub/Sub.md", "Sub.");
    commit(scratchDir, "initial");

    const { outputs, outDir } = await build(scratchDir);
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.equal(
      [...outputs.keys()].some((file) => file.includes("Sub")),
      false,
    );
  } finally {
    remove(scratchDir.dir);
  }
});

test("invalid UTF-8 in a page is replaced, not fatal", async () => {
  const scratchDir = scratch();
  try {
    fs.writeFileSync(
      path.join(scratchDir.dir, "Foo.md"),
      Buffer.concat([Buffer.from("# Foo\n\n", "utf8"), Buffer.from([0xff, 0xfe])]),
    );
    commit(scratchDir, "initial");

    const { outputs, outDir } = await build(scratchDir);
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.match(outputs.get("en/Foo.md") ?? "", /\uFFFD/u);
  } finally {
    remove(scratchDir.dir);
  }
});

test("a failing build writes nothing", async () => {
  const scratchDir = scratch();
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Foo.md", "Foo.");
    commit(scratchDir, "initial");

    const wiki = await Wiki.open(scratchDir.dir, {
      siteLanguage: "en",
      supportedLanguages: ["en", "ja"],
    });
    assert.throws(() => wiki.build(outDir), /missing translations/u);
    assert.deepEqual(fs.readdirSync(outDir), []);
  } finally {
    remove(scratchDir.dir);
    remove(outDir);
  }
});

test("an author name containing a pipe round-trips through META.md", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Foo.md", "Foo.");
    scratchDir.git("add", "-A");
    scratchDir.git("-c", "user.name=O-|Chan", "commit", "-qm", "authored");
    const wiki = await Wiki.open(scratchDir.dir);
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
    wiki.build(outDir);
    assert.match(fs.readFileSync(path.join(outDir, "en", "Foo.md"), "utf8"), /author: O-\|Chan/u);
    assert.match(fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8"), /O-\\\|Chan/u);

    // Read back: the escaped cell is one author, not two cells.
    const again = await Wiki.open(scratchDir.dir);
    again.build(outDir);
    assert.match(fs.readFileSync(path.join(outDir, "en", "Foo.md"), "utf8"), /author: O-\|Chan/u);
    fs.rmSync(outDir, { recursive: true, force: true });
  } finally {
    remove(scratchDir.dir);
  }
});

const refusalCases: {
  name: string;
  translations: string;
  options: Parameters<typeof Wiki.open>[1];
  expected: RegExp;
}[] = [
  {
    name: "a translation in a language the site does not support is refused",
    translations: "xx/Foo.md",
    options: { siteLanguage: "en", supportedLanguages: ["en", "ja"] },
    expected: /names a language the site does not support/u,
  },
  {
    name: "a translation with no original page is refused",
    translations: "ja/Missing.md",
    options: { siteLanguage: "en", supportedLanguages: ["en", "ja"] },
    expected: /has no original page/u,
  },
  {
    name: "a translation in the original's own language is refused",
    translations: "en/Foo.md",
    options: { siteLanguage: "en", supportedLanguages: ["en", "ja"] },
    expected: /same language as the original page/u,
  },
  {
    name: "a special page restated in its own language is refused",
    translations: "en/Home.md",
    options: { siteLanguage: "en", supportedLanguages: ["en", "ja"] },
    expected: /restates a special page in its own language/u,
  },
];

for (const refusal of refusalCases) {
  test(refusal.name, async () => {
    const scratchDir = scratch();
    const translations = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-translations-"));
    try {
      write(scratchDir, "Home.md", "Home.");
      write(scratchDir, "Foo.md", "Foo.");
      commit(scratchDir, "initial");
      const file = path.join(translations, refusal.translations);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, "Translated.");

      const wiki = await Wiki.open(scratchDir.dir, {
        ...refusal.options,
        translationsDir: translations,
      });
      const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
      assert.throws(() => wiki.build(outDir), refusal.expected);
      fs.rmSync(outDir, { recursive: true, force: true });
    } finally {
      remove(scratchDir.dir);
      remove(translations);
    }
  });
}

test("a translation whose file name is decomposed (NFD) is found", async () => {
  const scratchDir = scratch();
  const translations = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-translations-"));
  try {
    const composed = "Ca\u00F1on"; // NFC
    const decomposed = composed.normalize("NFD");
    write(scratchDir, `${composed}.md`, "Original.");
    commit(scratchDir, "initial");
    fs.mkdirSync(path.join(translations, "ja"));
    fs.writeFileSync(path.join(translations, "ja", `${decomposed}.md`), "翻訳。");

    const { outputs, outDir } = await build(scratchDir, {
      siteLanguage: "en",
      supportedLanguages: ["en", "ja"],
      translationsDir: translations,
    });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.ok(outputs.has(`ja/${composed}.md`), [...outputs.keys()].join(", "));
  } finally {
    remove(scratchDir.dir);
    remove(translations);
  }
});

test("a translated page is removed when its translation file disappears", async () => {
  const scratchDir = scratch();
  const translations = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-translations-"));
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Foo.md", "Foo.");
    commit(scratchDir, "initial");
    fs.mkdirSync(path.join(translations, "ja"));
    const translated = path.join(translations, "ja", "Foo.md");
    fs.writeFileSync(translated, "翻訳。");
    // No declared language set: this test is about the stale output,
    // not about completeness.
    const options = { siteLanguage: "en", translationsDir: translations };

    (await Wiki.open(scratchDir.dir, options)).build(outDir);
    assert.ok(fs.existsSync(path.join(outDir, "ja", "Foo.md")));

    fs.rmSync(translated);
    (await Wiki.open(scratchDir.dir, options)).build(outDir);
    assert.equal(fs.existsSync(path.join(outDir, "ja", "Foo.md")), false);
  } finally {
    remove(scratchDir.dir);
    remove(translations);
    remove(outDir);
  }
});

test("a redirect row that would shadow a page or Home is pruned", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Foo.md", "Foo.");
    write(scratchDir, "Bar.md", "Bar.");
    commit(scratchDir, "initial");
    // The first build writes META.md; then the state a rename leaves
    // behind is added: a redirect row standing alone for a name a page
    // (or the special Home) now bears.
    const firstOut = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
    (await Wiki.open(scratchDir.dir)).build(firstOut);
    fs.rmSync(firstOut, { recursive: true, force: true });
    const metaPath = path.join(scratchDir.dir, "META.md");
    // The page's own row is replaced by the redirect row, the state a
    // rename leaves before the name is taken again.
    const lines = fs
      .readFileSync(metaPath, "utf8")
      .trimEnd()
      .split("\n")
      .filter((line) => !line.includes("[[Foo]]"));
    lines.push("| [[Foo]] | | | | en | [[Bar]] |");
    lines.push("| [[Home]] | | | | en | [[Bar]] |");
    lines.push("| [[Free]] | | | | en | [[Bar]] |");
    fs.writeFileSync(metaPath, `${lines.join("\n")}\n`);

    const { outputs, outDir } = await build(scratchDir);
    fs.rmSync(outDir, { recursive: true, force: true });
    const meta = fs.readFileSync(metaPath, "utf8");
    assert.equal(/\[\[Foo\]\][^\n]*\[\[Bar\]\]/u.test(meta), false);
    assert.equal(/\[\[Home\]\][^\n]*\[\[Bar\]\]/u.test(meta), false);
    // The free alias stays, and is served as a redirect.
    assert.match(meta, /\[\[Free\]\][^\n]*\[\[Bar\]\]/u);
    assert.match(outputs.get("en/Free.md") ?? "", /kind: redirect/u);
    assert.match(outputs.get("en/Foo.md") ?? "", /kind: article/u);
  } finally {
    remove(scratchDir.dir);
  }
});

test("an incremental sync keeps META.md's curated fields across a rename", async () => {
  const scratchDir = scratch();
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
  try {
    write(scratchDir, "Old-name.md", "Old.");
    commit(scratchDir, "initial");
    (await Wiki.open(scratchDir.dir)).build(outDir);
    const head = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: scratchDir.dir,
      encoding: "utf8",
    }).trim();

    // A human curates the row, then the page is renamed.
    const metaPath = path.join(scratchDir.dir, "META.md");
    fs.writeFileSync(metaPath, fs.readFileSync(metaPath, "utf8").replace(/fixture/u, "curator"));
    scratchDir.git("mv", "Old-name.md", "New-name.md");
    commit(scratchDir, "rename");

    (await Wiki.open(scratchDir.dir, { prevHead: head })).build(outDir);
    const meta = fs.readFileSync(metaPath, "utf8");
    // The new name inherits the curated author; the old name becomes a redirect.
    assert.match(meta, /\[\[New name\]\][^\n]*curator/u);
    assert.match(meta, /\[\[Old name\]\][^\n]*\[\[New name\]\]/u);
    assert.match(
      fs.readFileSync(path.join(outDir, "en", "Old-name.md"), "utf8"),
      /kind: redirect/u,
    );
  } finally {
    remove(scratchDir.dir);
    remove(outDir);
  }
});
