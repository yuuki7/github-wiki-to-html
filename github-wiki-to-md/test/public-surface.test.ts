// The package's public surface, as package.json's exports spell it:
// the root, ./format and ./schema -- and nothing wider by accident.

import assert from "node:assert/strict";
import { test } from "vitest";
import * as root from "../lib/index.ts";
import * as format from "../lib/format.ts";
import * as schema from "../lib/schema.ts";
import { commitAll, makeScratch, openWiki, removeScratch, writeFile } from "./wiki-fixture.ts";

test("the root entry exports the Wiki, its page and its error", () => {
  assert.deepEqual(Object.keys(root).sort(), ["Wiki", "WikiError", "WikiPage"]);
});

test("the format entry exports the vocabulary, SPECIAL_PAGES included", () => {
  assert.deepEqual(Object.keys(format).sort(), [
    "SPECIAL_PAGES",
    "getSlug",
    "getTitle",
    "isSafeSlug",
    "isSpecial",
  ]);
  // The platform specials live here, not at the root: a reader of the
  // format needs them without loading the git side.
  assert.deepEqual([...format.SPECIAL_PAGES], ["Home", "_Header", "_Footer", "_Sidebar"]);
  assert.equal(format.isSpecial("Home"), true);
  assert.equal(format.isSpecial("Foo"), false);
});

test("the schema entry exports the front matter parser", () => {
  assert.deepEqual(Object.keys(schema).sort(), [
    "articleSchema",
    "pageSchema",
    "parsePageData",
    "redirectSchema",
    "specialSchema",
  ]);
});

test("a Wiki's internals are not public fields", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Foo.md", "Foo.");
    commitAll(scratchDir, "initial");
    const wiki = await openWiki(scratchDir);
    for (const field of [
      "git",
      "meta",
      "specialPages",
      "metaFile",
      "siteLanguage",
      "languageDetector",
      "ignoreMeta",
      "prevHead",
    ]) {
      assert.equal(field in wiki, false, field);
    }
    assert.equal(typeof wiki.head, "string");
    assert.equal(wiki.getPage("Foo")?.slug, "Foo");
  } finally {
    removeScratch(scratchDir);
  }
});
