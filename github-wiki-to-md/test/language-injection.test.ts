// The order a page's language is decided in: META row, the caller's
// detector, the site language, none. The detector itself is the
// caller's; the module only takes the injection.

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

test("an injected detector decides a page's language over the site's", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    commitAll(scratchDir, "initial");
    const wiki = await openWiki(scratchDir, {
      metaFile: null,
      siteLanguage: "en",
      languageDetector: () => "fr",
    });
    assert.equal(wiki.getPage("Foo")?.language, "fr");
    assert.ok(wiki.toMarkdown().has("fr/Foo.md"));

    // A detector with nothing to say falls through to the site.
    const silent = await openWiki(scratchDir, {
      metaFile: null,
      siteLanguage: "en",
      languageDetector: () => "",
    });
    assert.equal(silent.getPage("Foo")?.language, "en");
  } finally {
    removeScratch(scratchDir);
  }
});

test("a fresh META row's language: detector, then site, then the empty cell", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    commitAll(scratchDir, "initial");

    const detected = await buildOutputs(scratchDir, {
      siteLanguage: "en",
      languageDetector: () => "ja",
    });
    fs.rmSync(detected.outDir, { recursive: true, force: true });
    assert.match(
      fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8"),
      /\| \[\[Foo\]\] \|[^|]*\|[^|]*\|[^|]*\| ja \|/u,
    );

    fs.rmSync(path.join(scratchDir.dir, "META.md"));
    const sited = await buildOutputs(scratchDir, { siteLanguage: "en" });
    fs.rmSync(sited.outDir, { recursive: true, force: true });
    assert.match(
      fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8"),
      /\| \[\[Foo\]\] \|[^|]*\|[^|]*\|[^|]*\| en \|/u,
    );

    fs.rmSync(path.join(scratchDir.dir, "META.md"));
    const none = await buildOutputs(scratchDir, { siteLanguage: null });
    fs.rmSync(none.outDir, { recursive: true, force: true });
    // No detector and no site language: the cell is written empty, and
    // the page exports at the root with no language.
    assert.match(
      fs.readFileSync(path.join(scratchDir.dir, "META.md"), "utf8"),
      /\| \[\[Foo\]\] \|[^|]*\|[^|]*\|[^|]*\| \| \| \|/u,
    );
    assert.ok(none.outputs.has("Foo.md"));
    assert.equal((none.outputs.get("Foo.md") ?? "").includes('"language"'), false);
  } finally {
    removeScratch(scratchDir);
  }
});

test("a META row's language wins over the detector for the page", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    writeFile(
      scratchDir,
      "META.md",
      "| title | author | creation_date | modified_date | language | redirect_to | label |\n" +
        "| --- | --- | --- | --- | --- | --- | --- |\n" +
        "| [[Foo]] | fixture | 2025-01-01T00:00:00Z | 2025-01-01T00:00:00Z | de | | |\n",
    );
    commitAll(scratchDir, "initial");
    const wiki = await openWiki(scratchDir, {
      siteLanguage: "en",
      languageDetector: () => "fr",
    });
    assert.equal(wiki.getPage("Foo")?.language, "de");
  } finally {
    removeScratch(scratchDir);
  }
});
