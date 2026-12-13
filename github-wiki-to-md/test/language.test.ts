import assert from "node:assert/strict";
import { test } from "vitest";
import { detectChineseVariant, detectLanguage, normalizeLanguage } from "../lib/language.ts";

test("Chinese normalizes to a script code, and regions to plain codes", () => {
  assert.equal(normalizeLanguage("zh"), "zh");
  assert.equal(normalizeLanguage("zh-TW"), "zh-hant");
  assert.equal(normalizeLanguage("zh-Hans"), "zh");
  assert.equal(normalizeLanguage("en-US", null, ["en"]), "en");
  assert.equal(normalizeLanguage(null), null);
  assert.equal(normalizeLanguage(""), null);
});

test("the Chinese script is read from region codes first", () => {
  assert.equal(detectChineseVariant("zh-tw"), "zh-hant");
  assert.equal(detectChineseVariant("zh-hk"), "zh-hant");
  assert.equal(detectChineseVariant("zh-cn"), "zh");
  assert.equal(detectChineseVariant("zh-sg"), "zh");
});

test("the script of Chinese text is decided by its characters", () => {
  assert.equal(detectChineseVariant("zh", "这是我的文章，我们学习汉语，讨论数学问题。"), "zh");
  assert.equal(detectChineseVariant("zh", "這是我的文章，我們學習漢語，討論數學問題。"), "zh-hant");
  // No distinguishing character, or a tie: Simplified, the larger readership.
  assert.equal(detectChineseVariant("zh", "你好"), "zh");
  assert.equal(detectChineseVariant("zh", ""), "zh");
});

test("detection reads writing systems, as the placeholder it is", () => {
  assert.equal(detectLanguage("Hello, world."), "en");
  assert.equal(detectLanguage("これは日本語の文章です。"), "ja");
  assert.equal(detectLanguage("这是中文。"), "zh");
  assert.equal(detectLanguage("مرحبا بالعالم"), "ar");
  assert.equal(detectLanguage("안녕하세요"), "ko");
});
