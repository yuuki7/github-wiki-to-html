import assert from "node:assert/strict";
import { test } from "vitest";
import { missingVersions } from "../../../src/i18n/missing-versions.ts";

// The completeness rule, against a fixture configuration: the rule is a
// function of the entries, the declared languages and the default
// language, not of the real site's metadata.
const fixtureConfig = {
  name: "Fixture",
  defaultLanguage: "en",
  supportedLanguages: ["de", "en", "ja"],
};

test("missingVersions reports missing translations for originals", () => {
  const entries = [
    { type: "article", slug: "Hello", language: "en" },
    { type: "article", slug: "Hello", language: "de", translation: true },
  ].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), ["Hello (ja)"]);
});

test("missingVersions is empty for a complete set of versions", () => {
  const entries = [
    { type: "article", slug: "Hello", language: "en" },
    { type: "article", slug: "Hello", language: "de", translation: true },
    { type: "article", slug: "Hello", language: "ja", translation: true },
  ].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

test("missingVersions requires every language for a platform special", () => {
  // Home is site chrome: a missing version is fatal.
  const entries = [{ type: "special", slug: "Home", language: "en" }].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), ["Home (de)", "Home (ja)"]);
});

test("missingVersions exempts a caller's utility special", () => {
  // About is not one of the platform's special pages: no version is required.
  const entries = [{ type: "special", slug: "About", language: "en" }].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

test("missingVersions makes no originals of translations, redirects, or languageless entries", () => {
  const entries = [
    { type: "article", slug: "Hello", language: "ja", translation: true },
    { type: "redirect", slug: "Old", language: "en" },
    { type: "article", slug: "NoLanguage" },
  ].map((data) => ({ data }));

  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

test("missingVersions treats a non-default-language special as no original", () => {
  const entries = [{ type: "special", slug: "About", language: "ja" }].map((data) => ({ data }));
  assert.deepEqual(missingVersions(entries, fixtureConfig), []);
});

test("missingVersions lists the missing versions in sorted order", () => {
  const entries = [
    { type: "article", slug: "B", language: "en" },
    { type: "article", slug: "A", language: "en" },
  ].map((data) => ({ data }));
  assert.deepEqual(missingVersions(entries, fixtureConfig), [
    "A (de)",
    "A (ja)",
    "B (de)",
    "B (ja)",
  ]);
});

test("missingVersions exempts unpublished pages, but not unlisted ones", () => {
  const unpublished = [{ type: "article", slug: "Draft", language: "en", label: "unpublished" }];
  assert.deepEqual(
    missingVersions(
      unpublished.map((data) => ({ data })),
      fixtureConfig,
    ),
    [],
  );
  const unpublishedSpecial = [
    { type: "special", slug: "Home", language: "en", label: "unpublished" },
  ];
  assert.deepEqual(
    missingVersions(
      unpublishedSpecial.map((data) => ({ data })),
      fixtureConfig,
    ),
    [],
  );
  // Unlisted is served, so its versions are still required.
  const unlisted = [{ type: "article", slug: "Quiet", language: "en", label: "unlisted" }];
  assert.deepEqual(
    missingVersions(
      unlisted.map((data) => ({ data })),
      fixtureConfig,
    ),
    ["Quiet (de)", "Quiet (ja)"],
  );
});
