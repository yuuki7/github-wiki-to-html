import assert from "node:assert/strict";
import { test } from "vitest";
import {
  chineseVariant,
  detectLanguage,
  normalizeLanguage,
} from "../../../lib/github-wiki/language.ts";

test("Chinese normalizes to a script code, and regions to plain codes", () => {
  assert.equal(normalizeLanguage("zh"), "zh");
  assert.equal(normalizeLanguage("zh-TW"), "zh-hant");
  assert.equal(normalizeLanguage("zh-Hans"), "zh");
  assert.equal(normalizeLanguage("en-US", null, ["en"]), "en");
  // A code naming nothing is nothing.
  assert.equal(normalizeLanguage(null), null);
  assert.equal(normalizeLanguage(""), null);
});

test("the Chinese script is read from region codes first", () => {
  assert.equal(chineseVariant("zh-tw"), "zh-hant");
  assert.equal(chineseVariant("zh-hk"), "zh-hant");
  assert.equal(chineseVariant("zh-cn"), "zh");
  assert.equal(chineseVariant("zh-sg"), "zh");
});

test("the script of Chinese text is decided by its characters", () => {
  assert.equal(chineseVariant("zh", "这是我的文章，我们学习汉语，讨论数学问题。"), "zh");
  assert.equal(chineseVariant("zh", "這是我的文章，我們學習漢語，討論數學問題。"), "zh-hant");
  // No distinguishing character: Simplified, the larger readership.
  assert.equal(chineseVariant("zh", "你好"), "zh");
  assert.equal(chineseVariant("zh", ""), "zh");
});

test("detection reads writing systems, as the placeholder it is", () => {
  assert.equal(detectLanguage("Hello, world."), "en");
  assert.equal(detectLanguage("これは日本語の文章です。"), "ja");
  assert.equal(detectLanguage("这是中文。"), "zh");
  assert.equal(detectLanguage("مرحبا بالعالم"), "ar");
  assert.equal(detectLanguage("안녕하세요"), "ko");
});
