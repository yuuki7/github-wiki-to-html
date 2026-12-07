import assert from "node:assert/strict";
import { test } from "vitest";
import {
  aiStringsFor,
  directionFor,
  isLanguageCode,
  languageName,
  languageNameIn,
  languageNameInNominative,
  missingVersions,
  uiFor,
  type UiStrings,
} from "../../lib/i18n/i18n.ts";
import {
  absoluteUrl,
  escapeUrlPath,
  homeHref,
  pageHref,
} from "../../lib/routing/urls.ts";
import {
  defaultLanguage,
  siteUrl,
  supportedLanguages,
} from "../../lib/site-config.ts";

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

// The completeness rule, against a fixture configuration:
// the rule is a function of the entries and the declared
// languages, not of the real site's metadata.
const fixtureConfig = {
  name: "Fixture",
  defaultLanguage: "en",
  supportedLanguages: ["de", "en", "ja"],
};

test("missingVersions reports missing translations for originals", () => {
  const entries = [
    { kind: "article", slug: "Hello", language: "en" },
    { kind: "article", slug: "Hello", language: "de", translation: true },
  ].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), ["Hello (ja)"]);
});

test("missingVersions is empty for a complete set of versions", () => {
  const entries = [
    { kind: "article", slug: "Hello", language: "en" },
    { kind: "article", slug: "Hello", language: "de", translation: true },
    { kind: "article", slug: "Hello", language: "ja", translation: true },
  ].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

test("missingVersions treats a default-language special as an original", () => {
  const entries = [{ kind: "special", slug: "About", language: "en" }].map(
    (data) => ({ data }),
  );

  assert.deepEqual(missingVersions(entries, fixtureConfig), [
    "About (de)",
    "About (ja)",
  ]);
});

test("missingVersions makes no originals of translations, redirects, or languageless entries", () => {
  const entries = [
    { kind: "article", slug: "Hello", language: "ja", translation: true },
    { kind: "redirect", slug: "Old", language: "en" },
    { kind: "article", slug: "NoLanguage" },
  ].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

// The UiStrings as plain data, with the two functions
// called on a fixed name, so languages can be compared.
const snapshot = (ui: UiStrings) => ({
  editPage: ui.editPage,
  editPageFrom: ui.editPageFrom("Japanese"),
  byline: ui.byline,
  translationNotice: ui.translationNotice("Japanese"),
  originalArticle: ui.originalArticle,
  redirect: ui.redirect,
  contents: ui.contents,
  close: ui.close,
  aiSummarize: ui.aiSummarize,
  aiLoading: ui.aiLoading,
  aiSend: ui.aiSend,
  aiUnsupported: ui.aiUnsupported,
  aiError: ui.aiError,
  aiMessage: ui.aiMessage,
});

test("uiFor gives every supported language a complete set of strings", () => {
  for (const language of supportedLanguages) {
    const strings = snapshot(uiFor(language));
    for (const [key, value] of Object.entries(strings)) {
      assert.equal(typeof value, "string", `${language}.${key}`);
      assert.notEqual(value, "", `${language}.${key}`);
    }
    // The two interpolated strings carry the name given.
    assert.ok(strings.editPageFrom.includes("Japanese"));
    assert.ok(strings.translationNotice.includes("Japanese"));
  }
});

test("uiFor reads the language's own strings", () => {
  assert.equal(uiFor("en").contents, "Contents");
  assert.equal(uiFor("ja").contents, "目次");
  assert.equal(uiFor("de").contents, "Inhalt");
  assert.equal(
    uiFor("en").editPageFrom("Japanese"),
    "Edit this page (Japanese)",
  );
  assert.equal(uiFor("ja").translationNotice("英語"), "英語からの翻訳");
});

test("uiFor falls back to the default language for unsupported ones", () => {
  assert.deepEqual(snapshot(uiFor("fr")), snapshot(uiFor(defaultLanguage)));
});

test("aiStringsFor takes the AI's strings from the UI's", () => {
  assert.deepEqual(aiStringsFor(uiFor("en")), {
    summarize: "Summarize this article",
    loading: "Loading the model…",
    send: "Send",
    unsupported:
      "This browser does not support WebGPU, so the assistant cannot run.",
    error: "Something went wrong. Please try again.",
    message: "Message",
    float: "Float",
    dock: "Dock",
    fullscreen: "Full screen",
    minimize: "Minimize",
  });
});

test("escapeUrlPath is exactly encodeURIComponent", () => {
  assert.equal(escapeUrlPath("Hello-world"), "Hello-world");
  assert.equal(escapeUrlPath("a b"), "a%20b");
  assert.equal(escapeUrlPath("a/b"), "a%2Fb");
  assert.equal(escapeUrlPath("a?b"), "a%3Fb");
  // The characters encodeURIComponent leaves stay as they
  // are — github-wiki-to-md's escape implements the same rule.
  assert.equal(escapeUrlPath("it's"), "it's");
  assert.equal(
    escapeUrlPath("2次方程式が嫌い"),
    encodeURIComponent("2次方程式が嫌い"),
  );
});

test("pageHref roots originals and prefixes translations", () => {
  assert.equal(pageHref("en", "Hello"), "/Hello");
  assert.equal(pageHref("ja", "Hello"), "/Hello");
  assert.equal(pageHref("ja", "Hello", true), "/ja/Hello");
  assert.equal(
    pageHref("en", "2次方程式が嫌い"),
    `/${encodeURIComponent("2次方程式が嫌い")}`,
  );
});

test("homeHref is the root for the default language only", () => {
  assert.equal(homeHref(defaultLanguage), "/");
  assert.equal(homeHref("ja"), "/ja");
  assert.equal(homeHref("ar"), "/ar");
});

test("absoluteUrl joins the site's base URL", () => {
  assert.equal(absoluteUrl("/"), siteUrl);
  assert.equal(absoluteUrl("/ja"), `${siteUrl}/ja`);
  assert.equal(absoluteUrl("/Hello"), `${siteUrl}/Hello`);
});
