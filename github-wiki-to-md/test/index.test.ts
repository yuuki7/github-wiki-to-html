// The converter end to end, over a scratch git repository the test builds
// itself: real history, the metadata sync, the dialect rewriting and the
// output tree -- not the test wiki, and no site build.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { test } from "vitest";
import { writeMarkdownTree } from "../lib/write.ts";
import {
  buildOutputs as build,
  commitAll as commit,
  makeScratch as scratch,
  openWiki,
  removeScratch,
  writeFile as write,
} from "./wiki-fixture.ts";

test("a wiki builds into Markdown with front matter, links resolved", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "The home [[Foo]].");
    write(scratchDir, "Foo.md", "See [[Bar]] and ![[kuma.png]].");
    write(scratchDir, "Bar.md", "Bar.");
    write(scratchDir, "kuma.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff, 0xfe]));
    commit(scratchDir, "initial");

    const { outputs, bytes, outDir } = await build(scratchDir, { siteLanguage: "en" });
    fs.rmSync(outDir, { recursive: true, force: true });
    const foo = outputs.get("en/Foo.md");
    assert.ok(foo);
    assert.match(foo, /^---\n"type": "article"\n"title": "Foo"\n"slug": "Foo"\n/mu);
    assert.match(foo, /"creation_date": "2025-01-01T00:00:00Z"/u);
    assert.match(foo, /\[Bar\]\(\/Bar\)/u);
    assert.match(foo, /!\[kuma\]\(kuma\.png\)/u);
    assert.match(outputs.get("en/Home.md") ?? "", /"type": "special"\n(?:.*\n)*"language": "en"/u);
    assert.deepEqual(
      [...(bytes.get("en/kuma.png") ?? [])],
      [0x89, 0x50, 0x4e, 0x47, 0x00, 0xff, 0xfe],
    );
  } finally {
    removeScratch(scratchDir);
  }
});

test("a page's Markdown is its body, and its document adds the front matter", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Foo.md", "See [[Bar]].");
    write(scratchDir, "Bar.md", "Bar.");
    commit(scratchDir, "initial");
    const wiki = await openWiki(scratchDir);
    const page = wiki.getPage("Foo");
    assert.ok(page);
    // No front matter by default: the run never touches the history.
    assert.equal(page.toMarkdown(), "See [Bar](/Bar).");
    // Asked for, it carries the YAML block.
    assert.match(page.toYamlMarkdown(), /^---\n"type": "article"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("an uncommitted page is readable, but has no front matter to write", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Foo.md", "Committed.");
    commit(scratchDir, "initial");
    write(scratchDir, "Draft.md", "Not committed yet.");
    const wiki = await openWiki(scratchDir);
    assert.equal(wiki.getPage("Draft")?.toMarkdown(), "Not committed yet.");
    assert.throws(() => wiki.getPage("Draft")?.toYamlMarkdown(), /Draft is not committed/u);
  } finally {
    removeScratch(scratchDir);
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
    assert.match(redirect, /"type": "redirect"/u);
    assert.match(redirect, /"target_slug": "New-name"/u);
  } finally {
    removeScratch(scratchDir);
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
      "| title | author | creation_date | modified_date | language | redirect_to | label |\n",
    );
    write(scratchDir, "Foo.md", "Foo.");
    commit(scratchDir, "initial");

    // The module's default covers only the platform's special pages; a
    // repository file such as META.md is the caller's to leave out.
    const { outputs, outDir } = await build(scratchDir, {
      siteLanguage: "en",
    });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.match(outputs.get("en/Home.md") ?? "", /"type": "special"/u);
    assert.match(outputs.get("en/Home.md") ?? "", /"language": "en"/u);
    assert.match(outputs.get("en/_Footer.md") ?? "", /"type": "special"/u);
    assert.equal(outputs.has("en/META.md"), false);
  } finally {
    removeScratch(scratchDir);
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
    removeScratch(scratchDir);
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
    removeScratch(scratchDir);
  }
});

test("a page whose slug is a language code exports and links prefixed", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "See [[en]].");
    // Editors write what they write; /en is the English home's stub, so
    // the article named "en" is linked under its language prefix.
    write(scratchDir, "en.md", "Named like a language.");
    commit(scratchDir, "initial");

    const wiki = await openWiki(scratchDir, { siteLanguage: "en" });
    const outputs = wiki.toMarkdown();
    assert.match(outputs.get("en/en.md")?.toString() ?? "", /Named like a language/u);
    assert.match(outputs.get("en/Home.md")?.toString() ?? "", /\[en\]\(\/en\/en\)/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("an author name containing a pipe round-trips through META.md", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Foo.md", "Foo.");
    scratchDir.git("add", "-A");
    scratchDir.git("-c", "user.name=O-|Chan", "commit", "-qm", "authored");
    const wiki = await openWiki(scratchDir);
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
    writeMarkdownTree(outDir, wiki.toMarkdown());
    wiki.writeMeta();
    assert.match(
      fs.readFileSync(path.join(outDir, "en", "Foo.md"), "utf8"),
      /"author": "O-\\|Chan"/u,
    );
    assert.match(fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8"), /O-\\\|Chan/u);

    // Read back: the escaped cell is one author, not two cells.
    const again = await openWiki(scratchDir);
    writeMarkdownTree(outDir, again.toMarkdown());
    again.writeMeta();
    assert.match(
      fs.readFileSync(path.join(outDir, "en", "Foo.md"), "utf8"),
      /"author": "O-\\|Chan"/u,
    );
    fs.rmSync(outDir, { recursive: true, force: true });
  } finally {
    removeScratch(scratchDir);
  }
});

test("a redirect row that would shadow a page or Home is pruned", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Foo.md", "Foo.");
    write(scratchDir, "Bar.md", "Bar.");
    commit(scratchDir, "initial");
    // The first build writes the metadata table; then redirect rows are
    // added for names pages now bear: Foo's row is replaced by one, and
    // Home's and a free alias's are appended.
    const firstOut = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
    (await openWiki(scratchDir)).toMarkdown();
    writeMarkdownTree(firstOut, (await openWiki(scratchDir)).toMarkdown());
    (await openWiki(scratchDir)).writeMeta();
    fs.rmSync(firstOut, { recursive: true, force: true });
    const metaFile = path.join(scratchDir.dir, "META.md");
    const lines = fs
      .readFileSync(metaFile, "utf8")
      .trimEnd()
      .split("\n")
      .filter((line) => !line.includes("[[Foo]]"));
    lines.push("| [[Foo]] | | | | en | [[Bar]] | |");
    lines.push("| [[Home]] | | | | en | [[Bar]] | |");
    lines.push("| [[Free]] | | | | en | [[Bar]] | |");
    fs.writeFileSync(metaFile, `${lines.join("\n")}\n`);

    const { outputs, outDir } = await build(scratchDir);
    fs.rmSync(outDir, { recursive: true, force: true });
    const meta = fs.readFileSync(metaFile, "utf8");
    assert.equal(/\[\[Foo\]\][^\n]*\[\[Bar\]\]/u.test(meta), false);
    assert.equal(/\[\[Home\]\][^\n]*\[\[Bar\]\]/u.test(meta), false);
    assert.match(meta, /\[\[Free\]\][^\n]*\[\[Bar\]\]/u);
    assert.match(outputs.get("en/Free.md") ?? "", /"type": "redirect"/u);
    assert.match(outputs.get("en/Foo.md") ?? "", /"type": "article"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("an incremental sync keeps META.md's curated fields across a rename", async () => {
  const scratchDir = scratch();
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
  try {
    write(scratchDir, "Old-name.md", "Old.");
    commit(scratchDir, "initial");
    writeMarkdownTree(outDir, (await openWiki(scratchDir)).toMarkdown());
    (await openWiki(scratchDir)).writeMeta();
    const head = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: scratchDir.dir,
      encoding: "utf8",
    }).trim();

    const metaFile = path.join(scratchDir.dir, "META.md");
    fs.writeFileSync(metaFile, fs.readFileSync(metaFile, "utf8").replace(/fixture/u, "curator"));
    scratchDir.git("mv", "Old-name.md", "New-name.md");
    commit(scratchDir, "rename");

    const incremental = await openWiki(scratchDir, { prevHead: head });
    writeMarkdownTree(outDir, incremental.toMarkdown());
    incremental.writeMeta();
    const meta = fs.readFileSync(metaFile, "utf8");
    assert.match(meta, /\[\[New name\]\][^\n]*curator/u);
    assert.match(meta, /\[\[Old name\]\][^\n]*\[\[New name\]\]/u);
    assert.match(
      fs.readFileSync(path.join(outDir, "en", "Old-name.md"), "utf8"),
      /"type": "redirect"/u,
    );
  } finally {
    removeScratch(scratchDir);
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test("one page can be read and converted on its own", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Home.md", "Home.");
    write(scratchDir, "Foo.md", "See [[Bar]].");
    write(scratchDir, "Bar.md", "Bar.");
    commit(scratchDir, "initial");

    // No detector and no META row: the language is the site's.
    const wiki = await openWiki(scratchDir, { siteLanguage: "en" });
    const foo = wiki.getPage("Foo");
    assert.ok(foo);
    assert.equal(foo.slug, "Foo");
    assert.equal(foo.name, "Foo.md");
    assert.equal(foo.language, "en");
    assert.match(foo.toMarkdown(), /\[Bar\]\(\/Bar\)/u);
    assert.equal(wiki.getPage("Home")?.name, "Home.md");
    // The special set: the platform's, the caller's, and META when in use.
    assert.equal(wiki.getPage("Home")?.isSpecial(), true);
    assert.equal(wiki.getPage("Foo")?.isSpecial(), false);
    assert.equal(wiki.getPage("Nowhere"), undefined);
    // Without a default or a detector, the language is simply unknown.
    assert.equal(
      (await openWiki(scratchDir, { siteLanguage: null })).getPage("Foo")?.language,
      null,
    );
    assert.deepEqual(
      wiki
        .getPages()
        .map((page) => page.slug)
        .sort(),
      ["Bar", "Foo", "Home"],
    );
  } finally {
    removeScratch(scratchDir);
  }
});

test("an image asset's copies are independent bytes per language", async () => {
  const scratchDir = scratch();
  try {
    write(scratchDir, "Foo.md", "Foo. ![[kuma.png]]");
    write(scratchDir, "Bar.md", "Bar. ![[kuma.png]]");
    write(scratchDir, "kuma.png", Buffer.from([0x89, 0x50, 0x00, 0xff]));
    commit(scratchDir, "initial");
    const wiki = await openWiki(scratchDir, {
      metaFile: null,
      siteLanguage: "en",
      languageDetector: (text) => (text.startsWith("Bar") ? "ja" : "en"),
    });
    const outputs = wiki.toMarkdown();
    const en = outputs.get("en/kuma.png");
    const ja = outputs.get("ja/kuma.png");
    assert.ok(en instanceof Uint8Array && ja instanceof Uint8Array);
    assert.deepEqual([...en], [0x89, 0x50, 0x00, 0xff]);
    en[0] = 0;
    assert.deepEqual([...ja], [0x89, 0x50, 0x00, 0xff]);
  } finally {
    removeScratch(scratchDir);
  }
});
