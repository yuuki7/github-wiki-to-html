// The pure kernel, held by property: slugs, language directories, URL
// spelling, table cells and the detector's range.

import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { getSlug, getTitle, isSafeSlug } from "../lib/slugs.ts";
import { toLanguageDirectory } from "../lib/language.ts";
import { detectLanguage } from "../lib/language-detector.ts";
import { escapeUrlPath, formatLinkDestination } from "../lib/markdown/names.ts";
import { renderTableLine, splitCells } from "../lib/meta/row.ts";

const slugLike = fc.stringMatching(/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/u);

test("a slug survives the title round trip", () => {
  fc.assert(
    fc.property(slugLike, (slug) => {
      assert.equal(getSlug(getTitle(slug)), slug);
      assert.equal(isSafeSlug(slug), true);
    }),
  );
});

test("slugifying is idempotent, whatever the title", () => {
  fc.assert(
    fc.property(fc.string(), (title) => {
      assert.equal(getSlug(getSlug(title)), getSlug(title));
    }),
  );
});

test("a safe slug is one visible bounded segment", () => {
  fc.assert(
    fc.property(fc.string(), (slug) => {
      if (isSafeSlug(slug)) {
        assert.equal(slug.includes("/"), false);
        assert.equal(slug.includes("\\"), false);
        assert.equal(slug.startsWith("."), false);
        assert.ok(Buffer.byteLength(slug, "utf8") <= 252);
      }
    }),
  );
});

test("a language directory is a plain segment, und, or none", () => {
  const original = console.warn;
  console.warn = () => {};
  try {
    fc.assert(
      fc.property(fc.string(), (language) => {
        const directory = toLanguageDirectory(language);
        if (language === "") {
          assert.equal(directory, null);
        } else {
          assert.ok(directory !== null);
          assert.match(directory, /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/u);
        }
      }),
    );
  } finally {
    console.warn = original;
  }
});

test("an escaped path segment decodes back to itself", () => {
  const encodable = fc.string().filter((value) => {
    try {
      encodeURIComponent(value);
      return true;
    } catch {
      return false;
    }
  });
  fc.assert(
    fc.property(encodable, (value) => {
      const escaped = escapeUrlPath(value);
      assert.equal(escaped.includes("/"), false);
      assert.equal(decodeURIComponent(escaped), value);
    }),
  );
});

test("a link destination holds nothing that can split it downstream", () => {
  fc.assert(
    fc.property(fc.string(), (url) => {
      const destination = formatLinkDestination(url);
      const inner =
        destination.startsWith("<") && destination.endsWith(">")
          ? destination.slice(1, -1)
          : destination;
      assert.equal(/[<>\s\\]/u.test(inner), false, destination);
    }),
  );
});

test("a table cell round-trips when it holds no newline or edge space", () => {
  const cell = fc.string().filter((value) => !/[\r\n]/u.test(value) && value === value.trim());
  fc.assert(
    fc.property(cell, (value) => {
      assert.deepEqual(splitCells(renderTableLine([value])), [value]);
    }),
  );
});

test("the detector always answers one of its five codes", () => {
  fc.assert(
    fc.property(fc.string(), (text) => {
      assert.ok(["ja", "ko", "ar", "zh", "en"].includes(detectLanguage(text)));
      if (/[\u3040-\u30ff]/u.test(text)) {
        assert.equal(detectLanguage(text), "ja");
      }
    }),
  );
});
