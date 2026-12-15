import assert from "node:assert/strict";
import { test } from "vitest";
import {
  getTextDirection,
  interpretLanguage,
  isLanguageCode,
  languageName,
  languageNameIn,
  languageNameInNominative,
} from "../../../src/i18n/language.ts";
import { supportedLanguages } from "../../../src/site-config.ts";

test("getTextDirection returns rtl for RTL base languages and ltr otherwise", () => {
  assert.equal(getTextDirection("ar"), "rtl");
  assert.equal(getTextDirection("ar-EG"), "rtl");
  assert.equal(getTextDirection("fa"), "rtl");
  assert.equal(getTextDirection("he-IL"), "rtl");
  assert.equal(getTextDirection("ur"), "rtl");
  assert.equal(getTextDirection("en"), "ltr");
  assert.equal(getTextDirection("ja"), "ltr");
  assert.equal(getTextDirection("zh-hant"), "ltr");
  assert.equal(getTextDirection("fr"), "ltr");
});

test("isLanguageCode accepts ISO codes and rejects unknown tags", () => {
  assert.equal(isLanguageCode("en"), true);
  assert.equal(isLanguageCode("ja"), true);
  assert.equal(isLanguageCode("zh-hant"), true);
  assert.equal(isLanguageCode("fr"), true);
  assert.equal(isLanguageCode("eng"), true);
  assert.equal(isLanguageCode("en-US"), true);
  assert.equal(isLanguageCode("not-a-lang-code"), false);
  assert.equal(isLanguageCode("xx"), false);
  assert.equal(isLanguageCode("123"), false);
  assert.equal(isLanguageCode(""), false);
});

test("languageName gives each supported language its own name", () => {
  assert.equal(languageName("en"), "English");
  assert.equal(languageName("ja"), "日本語");
  assert.equal(languageName("zh"), "简体中文");
  assert.equal(languageName("zh-hant"), "繁體中文");
  assert.equal(languageName("ar"), "العربية");
  assert.equal(languageName("de"), "Deutsch");
  for (const language of supportedLanguages) {
    assert.notEqual(languageName(language), language);
  }
  assert.equal(languageName("fr"), "fr");
});

test("languageNameIn names a language as another language writes it", () => {
  assert.equal(languageNameIn("en", "ja"), "Japanese");
  assert.equal(languageNameIn("ja", "de"), "ドイツ語");
  assert.equal(languageNameIn("zh", "en"), "英语");
  // German's forms in the table are the declined ones its
  // notice sentence needs.
  assert.equal(languageNameIn("de", "ja"), "Japanischen");
  // A writing language with no row falls back to the target's own
  // name for itself.
  assert.equal(languageNameIn("fr", "ja"), "日本語");
});

test("languageNameInNominative undoes the German declension only", () => {
  assert.equal(languageNameInNominative("de", "ja"), "Japanisch");
  assert.equal(languageNameInNominative("de", "en"), "Englisch");
  assert.equal(languageNameInNominative("de", "de"), "Deutsch");
  assert.equal(languageNameInNominative("en", "ja"), "Japanese");
  assert.equal(languageNameInNominative("ja", "de"), "ドイツ語");
});

test("every language pair has a written name, in both directions", () => {
  // The tables are data, but a blank entry is a bug, not a style: a
  // sentence naming a language, and the switcher's label, would lose it.
  for (const language of supportedLanguages) {
    assert.notEqual(languageName(language).trim(), "", language);
    for (const target of supportedLanguages) {
      assert.notEqual(languageNameIn(language, target).trim(), "", `${language} names ${target}`);
      assert.notEqual(
        languageNameInNominative(language, target).trim(),
        "",
        `${language} names ${target} in the nominative`,
      );
    }
  }
});

// Interpreting a code the site did not declare verbatim: region variants
// collapse to the declared language, and Chinese resolves to a script.
const declared = ["ar", "de", "en", "ja", "zh", "zh-hant"];

test("interpretLanguage collapses region variants to the declared language", () => {
  assert.equal(interpretLanguage("en-US", declared), "en");
  assert.equal(interpretLanguage("en-GB", declared), "en");
  assert.equal(interpretLanguage("de-DE", declared), "de");
  assert.equal(interpretLanguage("ar-EG", declared), "ar");
  assert.equal(interpretLanguage("ja-JP", declared), "ja");
  assert.equal(interpretLanguage("EN", declared), "en");
  assert.equal(interpretLanguage("en_US", declared), "en");
  for (const language of declared) {
    assert.equal(interpretLanguage(language, declared), language);
  }
});

test("interpretLanguage resolves Chinese region and script codes", () => {
  assert.equal(interpretLanguage("zh-TW", declared), "zh-hant");
  assert.equal(interpretLanguage("zh-HK", declared), "zh-hant");
  assert.equal(interpretLanguage("zh-MO", declared), "zh-hant");
  assert.equal(interpretLanguage("zh-Hant", declared), "zh-hant");
  assert.equal(interpretLanguage("zh-CN", declared), "zh");
  assert.equal(interpretLanguage("zh-SG", declared), "zh");
  assert.equal(interpretLanguage("zh-Hans", declared), "zh");
  assert.equal(interpretLanguage("zh", declared), "zh");
});

test("interpretLanguage reads the Chinese script from the text when the code is bare", () => {
  const simplified = "这是我的文章，我们学习汉语，讨论数学问题。";
  const traditional = "這是我的文章，我們學習漢語，討論數學問題。";
  assert.equal(interpretLanguage("zh", declared, simplified), "zh");
  assert.equal(interpretLanguage("zh", declared, traditional), "zh-hant");
  // No script-only character votes: Simplified, the default.
  assert.equal(interpretLanguage("zh", declared, "你好"), "zh");
  assert.equal(interpretLanguage("zh", declared, ""), "zh");
  // A region that decides wins over the text.
  assert.equal(interpretLanguage("zh-TW", declared, simplified), "zh-hant");
  assert.equal(interpretLanguage("zh-CN", declared, traditional), "zh");
});

test("interpretLanguage leaves an undeclared language as its own code", () => {
  assert.equal(interpretLanguage("fr", declared), "fr");
  assert.equal(interpretLanguage("fr-FR", declared), "fr-fr");
  assert.equal(interpretLanguage("ko", declared), "ko");
});
