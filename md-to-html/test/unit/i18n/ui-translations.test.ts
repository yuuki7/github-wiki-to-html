import assert from "node:assert/strict";
import { test } from "vitest";
import { uiResources } from "../../../src/i18n/ui-translations.ts";
import { siteConfig } from "../../../src/site-config.ts";

test("every supported language has identical, non-empty UI translation keys", () => {
  const defaultLang = siteConfig.defaultLanguage;
  const baseResource = uiResources[defaultLang]?.translation;
  assert.ok(baseResource, `missing translation table for ${defaultLang}`);
  const expectedKeys = Object.keys(baseResource).sort();

  for (const lang of siteConfig.supportedLanguages) {
    const table = uiResources[lang]?.translation;
    assert.ok(table, `missing translation table for ${lang}`);
    const keys = Object.keys(table).sort();
    assert.deepEqual(keys, expectedKeys, `key mismatch for language ${lang}`);
    for (const key of keys) {
      assert.ok(
        typeof table[key] === "string" && table[key].trim().length > 0,
        `${lang}.${key} must be a non-empty string`,
      );
    }
  }
});
