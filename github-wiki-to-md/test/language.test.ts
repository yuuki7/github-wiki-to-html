// The module keeps only the detector contract; interpreting a code (region
// variants, Chinese script, the supported set) is the application's.

import assert from "node:assert/strict";
import { test } from "vitest";
import { toLanguageDirectory } from "../lib/language.ts";

test("a language becomes a directory name only in the allowed format", () => {
  // Editors' own codes are admitted: the format is the allowlist, not BCP 47.
  assert.equal(toLanguageDirectory("en"), "en");
  assert.equal(toLanguageDirectory("zh-hant"), "zh-hant");
  assert.equal(toLanguageDirectory("Kansai"), "Kansai");
  assert.equal(toLanguageDirectory("ja-x-custom"), "ja-x-custom");
  // Nothing means no directory, and is not "und".
  assert.equal(toLanguageDirectory(null), null);
  assert.equal(toLanguageDirectory(""), null);
  // Anything else can never reach a path, and is reported as "und".
  const warned: string[] = [];
  const original = console.warn;
  console.warn = (message: string) => warned.push(message);
  try {
    assert.equal(toLanguageDirectory("../evil"), "und");
    assert.equal(toLanguageDirectory("a/b"), "und");
    assert.equal(toLanguageDirectory(".hidden"), "und");
  } finally {
    console.warn = original;
  }
  assert.equal(warned.length, 3);
});
