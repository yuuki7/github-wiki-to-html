// The writing-system detector the CLI supplies, and the order a page's
// language is decided in: META row, detector, site, none.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { detectLanguage } from "../lib/language-detector.ts";
import {
  buildOutputs,
  commitAll,
  makeScratch,
  openWiki,
  removeScratch,
  writeFile,
} from "./wiki-fixture.ts";

test("the detector reads the writing system, in its fixed order", () => {
  assert.equal(detectLanguage("これはテストです"), "ja");
  assert.equal(detectLanguage("カタカナ"), "ja");
  assert.equal(detectLanguage("한국어"), "ko");
  assert.equal(detectLanguage("العربية"), "ar");
  assert.equal(detectLanguage("中文"), "zh");
  assert.equal(detectLanguage("English text"), "en");
  assert.equal(detectLanguage("12345"), "en");
  assert.equal(detectLanguage(""), "en");
});

test("kanji alone reads as Chinese: kana is what makes Japanese", () => {
  // The known limit of a writing-system heuristic, pinned as it stands.
  assert.equal(detectLanguage("人格形成"), "zh");
  assert.equal(detectLanguage("人格形成の話"), "ja");
});

test("the order is ja, then ko, then ar, then zh, then en", () => {
  assert.equal(detectLanguage("かな 한국어"), "ja");
  assert.equal(detectLanguage("한국어 العربية"), "ko");
  assert.equal(detectLanguage("العربية 中文"), "ar");
  assert.equal(detectLanguage("中文 English"), "zh");
});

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
