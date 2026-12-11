import assert from "node:assert/strict";
import { test } from "vitest";
import { missingVersions } from "../../../src/i18n/missing-versions.ts";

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
  const entries = [{ kind: "special", slug: "About", language: "en" }].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), ["About (de)", "About (ja)"]);
});

test("missingVersions makes no originals of translations, redirects, or languageless entries", () => {
  const entries = [
    { kind: "article", slug: "Hello", language: "ja", translation: true },
    { kind: "redirect", slug: "Old", language: "en" },
    { kind: "article", slug: "NoLanguage" },
  ].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

test("missingVersions treats a non-default-language special as no original", () => {
  const entries = [{ kind: "special", slug: "About", language: "ja" }].map((data) => ({ data }));
  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

test("missingVersions lists the missing versions in sorted order", () => {
  // Insertion order is B before A; the answer is the sorted list.
  const entries = [
    { kind: "article", slug: "B", language: "en" },
    { kind: "article", slug: "A", language: "en" },
  ].map((data) => ({ data }));
  assert.deepEqual(missingVersions(entries, fixtureConfig), [
    "A (de)",
    "A (ja)",
    "B (de)",
    "B (ja)",
  ]);
});
