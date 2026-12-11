import assert from "node:assert/strict";
import { test } from "vitest";
import { defaultLanguage } from "../../src/site-language.ts";
import { site } from "../../src/site-config.ts";

test("site-language exports the validated default language without pulling Zod", () => {
  assert.equal(defaultLanguage, site.language);
});
