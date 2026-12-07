import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { escapeUrlPath, homeHref, pageHref } from "../../lib/routing/urls.ts";

// Properties of the URL builders, over generated inputs:
// the example tests pin the spellings that matter; these
// pin the shape for every input — an escaped slug is one
// segment and decodes back to the slug itself, so a link
// built here names the page it was built from.

const encodable = fc.string().filter((s) => {
  try {
    encodeURIComponent(s);
    return true;
  } catch {
    return false;
  }
});

test("an escaped slug is one segment and decodes back to the slug", () => {
  fc.assert(
    fc.property(encodable, (slug) => {
      const escaped = escapeUrlPath(slug);
      assert.ok(!escaped.includes("/"));
      assert.equal(decodeURIComponent(escaped), slug);
    }),
  );
});

test("a page href's last segment decodes back to the slug, under its language for a translation", () => {
  fc.assert(
    fc.property(encodable, fc.constantFrom("ja", "de", "ar"), (slug, lang) => {
      const original = pageHref(lang, slug, false);
      assert.equal(original, `/${escapeUrlPath(slug)}`);
      const translation = pageHref(lang, slug, true);
      assert.ok(translation.startsWith(`/${lang}/`));
      assert.equal(
        decodeURIComponent(translation.slice(lang.length + 2)),
        slug,
      );
    }),
  );
});

test("a home href is one segment naming the language", () => {
  fc.assert(
    fc.property(fc.constantFrom("ja", "de", "zh", "zh-hant", "ar"), (lang) => {
      assert.equal(homeHref(lang), `/${lang}`);
    }),
  );
});
