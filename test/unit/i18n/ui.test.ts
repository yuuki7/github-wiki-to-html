import assert from "node:assert/strict";
import { test } from "vitest";
import { type UiStrings, aiStringsFor, uiFor } from "../../../src/i18n/ui.ts";
import { defaultLanguage, supportedLanguages } from "../../../src/site-config.ts";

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
  assert.equal(uiFor("en").editPageFrom("Japanese"), "Edit this page (Japanese)");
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
    error: "Something went wrong. Please try again.",
    message: "Message",
    float: "Float",
    dock: "Dock",
    fullscreen: "Full screen",
    minimize: "Minimize",
    retry: "Try again",
    user: "You",
    assistant: "Assistant",
  });
});
