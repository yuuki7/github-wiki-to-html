import assert from "node:assert/strict";
import { test } from "vitest";
import {
  directionFor,
  isLanguageCode,
  languageName,
  languageNameIn,
  languageNameInNominative,
} from "../../../src/i18n/language.ts";
import { supportedLanguages } from "../../../src/site-config.ts";

test("directionFor returns rtl for RTL base languages and ltr otherwise", () => {
  assert.equal(directionFor("ar"), "rtl");
  assert.equal(directionFor("ar-EG"), "rtl");
  assert.equal(directionFor("fa"), "rtl");
  assert.equal(directionFor("he-IL"), "rtl");
  assert.equal(directionFor("ur"), "rtl");
  assert.equal(directionFor("en"), "ltr");
  assert.equal(directionFor("ja"), "ltr");
  assert.equal(directionFor("zh-hant"), "ltr");
  assert.equal(directionFor("fr"), "ltr");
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
  // A language the site does not support is echoed back.
  assert.equal(languageName("fr"), "fr");
});

test("languageNameIn names a language as another language writes it", () => {
  assert.equal(languageNameIn("en", "ja"), "Japanese");
  assert.equal(languageNameIn("ja", "de"), "ドイツ語");
  assert.equal(languageNameIn("zh", "en"), "英语");
  // German's forms in the table are the declined ones its
  // notice sentence needs.
  assert.equal(languageNameIn("de", "ja"), "Japanischen");
  // A language with no row of its own falls back to the
  // target's own name for itself.
  assert.equal(languageNameIn("fr", "ja"), "日本語");
});

test("languageNameInNominative undoes the German declension only", () => {
  assert.equal(languageNameInNominative("de", "ja"), "Japanisch");
  assert.equal(languageNameInNominative("de", "en"), "Englisch");
  assert.equal(languageNameInNominative("de", "de"), "Deutsch");
  // Every other language reads the same as languageNameIn.
  assert.equal(languageNameInNominative("en", "ja"), "Japanese");
  assert.equal(languageNameInNominative("ja", "de"), "ドイツ語");
});

test("every language pair has a written name, in both directions", () => {
  // The tables are data, but a blank entry is a bug, not a style:
  // a sentence naming a language would lose the name.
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
