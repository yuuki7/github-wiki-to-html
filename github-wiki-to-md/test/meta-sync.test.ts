// The META.md cache order: reading rows or a page first must never make a
// later sync or write skip the sync, and a page read on its own must
// agree with the export.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import {
  buildOutputs,
  commitAll,
  makeScratch,
  openWiki,
  removeScratch,
  writeFile,
} from "./wiki-fixture.ts";

const metaHeader =
  "| title | author | creation_date | modified_date | language | redirect_to | label |\n" +
  "| --- | --- | --- | --- | --- | --- | --- |\n";

test("reading a page before writing META.md does not skip the sync", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Old-name.md", "The old page.");
    commitAll(scratchDir, "initial");
    scratchDir.git("mv", "Old-name.md", "New-name.md");
    writeFile(scratchDir, "META.md", metaHeader);
    commitAll(scratchDir, "rename");

    const wiki = await openWiki(scratchDir);
    // Read first: the page, and the rows as the file holds them.
    assert.equal(wiki.getPage("New-name")?.slug, "New-name");
    assert.equal(wiki.getMetaRows().size, 0);
    wiki.writeMeta();

    const meta = fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8");
    assert.match(meta, /\| \[\[New name\]\] \|/u);
    assert.match(meta, /\| \[\[Old name\]\] \|.*\| \[\[New name\]\] \|/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("a page's own document agrees with the export, read before any sync", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo, first version.");
    writeFile(
      scratchDir,
      "META.md",
      metaHeader +
        "| [[Foo]] | curator | 2025-01-01T00:00:00Z | 2025-01-01T00:00:00Z | ja | | unlisted |\n",
    );
    commitAll(scratchDir, "initial");
    writeFile(scratchDir, "Foo.md", "Foo, second version. See [[Bar]].");
    writeFile(scratchDir, "Bar.md", "Bar.");
    scratchDir.git("add", "-A");
    scratchDir.git(
      "-c",
      "user.name=someone-else",
      "commit",
      "-qm",
      "edit",
      "--date=2025-06-01T00:00:00Z",
    );

    const wiki = await openWiki(scratchDir);
    const page = wiki.getPage("Foo");
    assert.ok(page);
    // The META row's language, not the site's: the page and the export
    // place it in the same directory.
    assert.equal(page.language, "ja");
    const own = page.toYamlMarkdown();
    const exported = wiki.toMarkdown().get("ja/Foo.md");
    assert.equal(own, exported);
    // The curated author and label survive; the modified date is the
    // history's, refreshed by the sync the page read triggered.
    assert.match(own, /"author": "curator"/u);
    assert.match(own, /"label": "unlisted"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("the author is the page's creator, with or without META.md", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Created.");
    scratchDir.git("add", "-A");
    scratchDir.git("-c", "user.name=creator", "commit", "-qm", "create");
    writeFile(scratchDir, "Foo.md", "Edited by another hand.");
    scratchDir.git("add", "-A");
    scratchDir.git("-c", "user.name=editor", "commit", "-qm", "edit");

    // No META.md: the front matter names the creator.
    const bare = await openWiki(scratchDir, { metaFile: null });
    assert.match(bare.getPage("Foo")?.toYamlMarkdown() ?? "", /"author": "creator"/u);

    // A fresh META row names the creator too, not the latest editor.
    const withMeta = await openWiki(scratchDir);
    assert.equal(withMeta.syncMeta().get("Foo")?.author, "creator");
    assert.match(withMeta.toMarkdown().get("en/Foo.md")?.toString() ?? "", /"author": "creator"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("rows handed out are copies: mutating them changes nothing inside", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    writeFile(
      scratchDir,
      "META.md",
      metaHeader + "| [[Foo]] | curator | 2025-01-01T00:00:00Z | 2025-01-01T00:00:00Z | en | | |\n",
    );
    commitAll(scratchDir, "initial");

    const wiki = await openWiki(scratchDir);
    const rows = wiki.getMetaRows();
    rows.get("Foo")!.author = "tampered";
    (rows as Map<string, unknown>).delete("Foo");
    assert.equal(wiki.getMetaRows().get("Foo")?.author, "curator");

    const synced = wiki.syncMeta();
    synced.get("Foo")!.author = "tampered";
    assert.equal(wiki.getMetadata("Foo")?.author, "curator");
    assert.match(wiki.toMarkdown().get("en/Foo.md")?.toString() ?? "", /"author": "curator"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("labels: article, redirect and special rows carry theirs to the front matter", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Home.md", "Home.");
    writeFile(scratchDir, "Foo.md", "Foo.");
    writeFile(scratchDir, "Bar.md", "Bar.");
    writeFile(
      scratchDir,
      "META.md",
      metaHeader +
        "| [[Foo]] | fixture | 2025-01-01T00:00:00Z | 2025-01-01T00:00:00Z | en | | unlisted |\n" +
        "| [[Old]] | | | | en | [[Foo]] | unpublished |\n" +
        "| [[Home]] | | | | en | | unpublished |\n",
    );
    commitAll(scratchDir, "initial");

    const { outputs, outDir } = await buildOutputs(scratchDir);
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.match(outputs.get("en/Foo.md") ?? "", /"label": "unlisted"/u);
    assert.match(outputs.get("en/Old.md") ?? "", /"type": "redirect"/u);
    assert.match(outputs.get("en/Old.md") ?? "", /"label": "unpublished"/u);
    assert.match(outputs.get("en/Home.md") ?? "", /"type": "special"/u);
    assert.match(outputs.get("en/Home.md") ?? "", /"label": "unpublished"/u);

    // The special row survives the sync and is written back, label and all.
    const meta = fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8");
    assert.match(meta, /\| \[\[Home\]\] \|.*\| unpublished \|/u);
    assert.match(meta, /\| \[\[Old\]\] \|.*\| \[\[Foo\]\] \| unpublished \|/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("a malformed label is refused at parse, naming the line; any word parses", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    commitAll(scratchDir, "initial");
    for (const label of ["un listed", "unlisted unpublished", "a-b"]) {
      writeFile(
        scratchDir,
        "META.md",
        metaHeader +
          `| [[Foo]] | fixture | 2025-01-01T00:00:00Z | 2025-01-01T00:00:00Z | en | | ${label} |\n`,
      );
      const wiki = await openWiki(scratchDir);
      assert.throws(() => wiki.getMetaRows(), /malformed label .*\(line 3\)/u, label);
      assert.throws(() => wiki.toMarkdown(), /malformed label/u, label);
    }
    writeFile(
      scratchDir,
      "META.md",
      metaHeader +
        "| [[Foo]] | fixture | 2025-01-01T00:00:00Z | 2025-01-01T00:00:00Z | en | | draft |\n",
    );
    const wiki = await openWiki(scratchDir);
    assert.equal(wiki.getMetaRows().get("Foo")?.label, "draft");
  } finally {
    removeScratch(scratchDir);
  }
});

test("without META.md there are no labels: unlisted cannot take effect", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    writeFile(
      scratchDir,
      "META.md",
      metaHeader +
        "| [[Foo]] | fixture | 2025-01-01T00:00:00Z | 2025-01-01T00:00:00Z | en | | unlisted |\n",
    );
    commitAll(scratchDir, "initial");

    // No META.md in use: the table in the wiki is an ordinary page, and
    // no output carries a label.
    const bare = await buildOutputs(scratchDir, { metaFile: null });
    fs.rmSync(bare.outDir, { recursive: true, force: true });
    assert.match(bare.outputs.get("en/Foo.md") ?? "", /"type": "article"/u);
    assert.equal((bare.outputs.get("en/Foo.md") ?? "").includes('"label"'), false);
    assert.match(bare.outputs.get("en/META.md") ?? "", /"type": "article"/u);

    // ignoreMeta disregards the committed table the same way.
    const ignored = await buildOutputs(scratchDir, { ignoreMeta: true });
    fs.rmSync(ignored.outDir, { recursive: true, force: true });
    assert.equal((ignored.outputs.get("en/Foo.md") ?? "").includes('"label"'), false);
    assert.match(ignored.outputs.get("en/META.md") ?? "", /"type": "article"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("the metadata file's own name is the special one, not always META", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Home.md", "Home.");
    writeFile(scratchDir, "Foo.md", "Foo.");
    writeFile(scratchDir, "META.md", "An ordinary page that happens to be named META.");
    writeFile(scratchDir, "About.md", metaHeader);
    commitAll(scratchDir, "initial");

    const wiki = await openWiki(scratchDir, {
      metaFile: path.join(scratchDir.dir, "About.md"),
    });
    // The platform specials are always special; the metadata file joins
    // them under its own name; an unrelated META is an article.
    assert.equal(wiki.getPage("Home")?.isSpecial(), true);
    assert.equal(wiki.getPage("About")?.isSpecial(), true);
    assert.equal(wiki.getPage("META")?.isSpecial(), false);

    const { outputs, outDir } = await buildOutputs(scratchDir, {
      metaFile: path.join(scratchDir.dir, "About.md"),
    });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.equal(outputs.has("en/About.md"), false);
    assert.match(outputs.get("en/META.md") ?? "", /"type": "article"/u);
    // The table was written to About.md, not to META.md.
    assert.match(fs.readFileSync(path.join(scratchDir.dir, "About.md"), "utf8"), /\[\[Foo\]\]/u);
    assert.equal(
      fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8"),
      "An ordinary page that happens to be named META.",
    );
  } finally {
    removeScratch(scratchDir);
  }
});

test("an uncommitted draft is readable, but stops the export and the META write", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Committed.");
    commitAll(scratchDir, "initial");
    writeFile(scratchDir, "Draft.md", "Not committed yet.");

    const wiki = await openWiki(scratchDir);
    assert.equal(wiki.getPage("Draft")?.toMarkdown(), "Not committed yet.");
    assert.equal(wiki.getPage("Foo")?.toMarkdown(), "Committed.");
    assert.throws(() => wiki.getPage("Draft")?.toYamlMarkdown(), /Draft is not committed/u);
    assert.throws(() => wiki.toMarkdown(), /Draft is not committed/u);
    assert.throws(() => wiki.writeMeta(), /Draft is not committed/u);
  } finally {
    removeScratch(scratchDir);
  }
});
