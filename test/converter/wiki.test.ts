import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { test } from "vitest";
import { Wiki } from "../../lib/converter/wiki.ts";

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
