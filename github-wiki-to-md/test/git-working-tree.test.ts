// The working tree as it stands: edits and deletions are seen, nothing
// outside the repository is read, and a directory or a symlink is a
// page exactly when the export treats it as one.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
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

test("an edit after a read is seen, and a deletion leaves nothing behind", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "First version.");
    commitAll(scratchDir, "initial");
    const wiki = await openWiki(scratchDir, { metaFile: null });
    assert.equal(wiki.getText("Foo.md"), "First version.");
    assert.equal(wiki.getPage("Foo")?.getSource(), "First version.");

    writeFile(scratchDir, "Foo.md", "Second version.");
    assert.equal(wiki.getText("Foo.md"), "Second version.");
    assert.equal(wiki.getPage("Foo")?.getSource(), "Second version.");

    fs.rmSync(path.join(scratchDir.dir, "Foo.md"));
    assert.equal(wiki.getText("Foo.md"), "");
    assert.equal(wiki.getPage("Foo"), undefined);
  } finally {
    removeScratch(scratchDir);
  }
});

test("nothing outside the repository is read, by path or by slug", async () => {
  const scratchDir = makeScratch();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-outside-"));
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    commitAll(scratchDir, "initial");
    fs.writeFileSync(path.join(outside, "secret.md"), "Secret.");
    const wiki = await openWiki(scratchDir, { metaFile: null });
    const escape = path.relative(scratchDir.dir, path.join(outside, "secret.md"));
    assert.throws(() => wiki.getText(escape), /outside the wiki/u);
    assert.throws(() => wiki.getText(path.join(outside, "secret.md")), /outside the wiki/u);
    assert.equal(wiki.getPage(escape.slice(0, -".md".length)), undefined);
    assert.equal(wiki.getPage("../../etc/passwd"), undefined);
  } finally {
    fs.rmSync(outside, { recursive: true, force: true });
    removeScratch(scratchDir);
  }
});

test("a directory named like a page is not a page", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Bar.md", "Bar.");
    fs.mkdirSync(path.join(scratchDir.dir, "Foo.md"));
    commitAll(scratchDir, "initial");

    const wiki = await openWiki(scratchDir, { metaFile: null });
    assert.equal(wiki.getPage("Foo"), undefined);
    assert.equal(wiki.getText("Foo.md"), "");
    const { outputs, outDir } = await buildOutputs(scratchDir, { metaFile: null });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.equal(outputs.has("en/Foo.md"), false);
    assert.match(outputs.get("en/Bar.md") ?? "", /"type": "article"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("a symlink to a page in the wiki is a page, in the list and the export", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo body.");
    fs.symlinkSync("Foo.md", path.join(scratchDir.dir, "Link.md"));
    commitAll(scratchDir, "initial");

    const wiki = await openWiki(scratchDir, { metaFile: null });
    assert.equal(wiki.getPage("Link")?.getSource(), "Foo body.");
    assert.deepEqual(
      wiki
        .getPages()
        .map((page) => page.slug)
        .sort(),
      ["Foo", "Link"],
    );
    const { outputs, outDir } = await buildOutputs(scratchDir, { metaFile: null });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.match(outputs.get("en/Link.md") ?? "", /Foo body\./u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("a symlink out of the wiki is not a page and is not read", async () => {
  const scratchDir = makeScratch();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-outside-"));
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    fs.writeFileSync(path.join(outside, "secret.md"), "Secret.");
    fs.symlinkSync(path.join(outside, "secret.md"), path.join(scratchDir.dir, "Link.md"));
    commitAll(scratchDir, "initial");

    const wiki = await openWiki(scratchDir, { metaFile: null });
    assert.equal(wiki.getPage("Link"), undefined);
    assert.throws(() => wiki.getText("Link.md"), /outside the wiki/u);
    const { outputs, outDir } = await buildOutputs(scratchDir, { metaFile: null });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.equal(
      [...outputs.values()].some((content) => content.includes("Secret.")),
      false,
    );
  } finally {
    fs.rmSync(outside, { recursive: true, force: true });
    removeScratch(scratchDir);
  }
});

test("a name renamed from two predecessors is refused, not silently chosen", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "A.md", "Page A, with enough body to link a rename.");
    writeFile(scratchDir, "D.md", "Page D, with enough body to link a rename.");
    commitAll(scratchDir, "initial");
    scratchDir.git("mv", "A.md", "B.md");
    commitAll(scratchDir, "A becomes B");
    scratchDir.git("mv", "B.md", "C.md");
    commitAll(scratchDir, "B becomes C");
    scratchDir.git("mv", "D.md", "B.md");
    commitAll(scratchDir, "D reuses B");

    const wiki = await openWiki(scratchDir, { metaFile: null });
    assert.throws(() => wiki.toMarkdown(), /B\.md was renamed from both/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("a rename chain redirects every old name to the current page", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "A.md", "The page, renamed twice over its life.");
    commitAll(scratchDir, "initial");
    scratchDir.git("mv", "A.md", "B.md");
    commitAll(scratchDir, "A becomes B");
    scratchDir.git("mv", "B.md", "C.md");
    commitAll(scratchDir, "B becomes C");

    const { outputs, outDir } = await buildOutputs(scratchDir, { metaFile: null });
    fs.rmSync(outDir, { recursive: true, force: true });
    assert.match(outputs.get("en/A.md") ?? "", /"target_slug": "C"/u);
    assert.match(outputs.get("en/B.md") ?? "", /"target_slug": "C"/u);
    assert.match(outputs.get("en/C.md") ?? "", /"type": "article"/u);
  } finally {
    removeScratch(scratchDir);
  }
});
