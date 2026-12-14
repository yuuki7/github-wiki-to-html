import assert from "node:assert/strict";
import { test } from "vitest";
import { detectLanguage } from "../lib/language.ts";

// The module keeps only the detector contract; interpreting a code (region
// variants, Chinese script, the supported set) is the application's.

test("detection reads writing systems, as the placeholder it is", () => {
  assert.equal(detectLanguage("Hello, world."), "en");
  assert.equal(detectLanguage("これは日本語の文章です。"), "ja");
  assert.equal(detectLanguage("这是中文。"), "zh");
  assert.equal(detectLanguage("مرحبا بالعالم"), "ar");
  assert.equal(detectLanguage("안녕하세요"), "ko");
});
