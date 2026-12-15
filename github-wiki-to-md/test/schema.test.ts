import assert from "node:assert/strict";
import { test } from "vitest";
import { parsePageData } from "../lib/schema.ts";

const article = {
  type: "article",
  title: "Example",
  slug: "Example",
  author: "yuuki",
  creation_date: "2025-01-01T00:00:00Z",
  modified_date: "2025-01-02T00:00:00Z",
  language: "en",
};

test("normalizes optional article defaults", () => {
  assert.deepEqual(parsePageData(article, "en/Example.md"), {
    ...article,
    translation: false,
    listed: true,
  });
});

test("keeps the article's stated options and original language", () => {
  assert.deepEqual(
    parsePageData(
      {
        ...article,
        translation: true,
        listed: false,
        original_language: "ja",
      },
      "en/Example.md",
    ),
    {
      ...article,
      translation: true,
      listed: false,
      original_language: "ja",
    },
  );
});

test("rejects unknown metadata instead of silently stripping it", () => {
  assert.throws(
    () => parsePageData({ ...article, modified: "yesterday" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: .*Unrecognized key/u,
  );
});

test("rejects empty required identifiers with the source path", () => {
  assert.throws(
    () => parsePageData({ ...article, slug: "" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: slug:/u,
  );
  assert.throws(
    () => parsePageData({ ...article, title: "" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: title:/u,
  );
  assert.throws(
    () => parsePageData({ ...article, language: "" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: language:/u,
  );
});

test("rejects unknown page kinds", () => {
  assert.throws(
    () => parsePageData({ ...article, type: "redirect" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter:/u,
  );
});

test("rejects a missing type and a non-object front matter", () => {
  const { type: _type, ...noType } = article;
  assert.throws(
    () => parsePageData(noType, "en/Example.md"),
    /en\/Example\.md: invalid front matter:/u,
  );
  assert.throws(
    () => parsePageData("just a string", "en/Example.md"),
    /en\/Example\.md: invalid front matter:/u,
  );
});

test("a date given as a Date is normalized to the canonical string", () => {
  const parsed = parsePageData(
    {
      ...article,
      creation_date: new Date("2025-01-01T00:00:00Z"),
    },
    "en/Example.md",
  );
  assert.equal(parsed.type, "article");
  assert.equal(parsed.type === "article" ? parsed.creation_date : null, "2025-01-01T00:00:00Z");
});

test("rejects dates outside the strict ISO form", () => {
  // The canonical form is second-precision UTC; anything else is refused.
  assert.throws(
    () => parsePageData({ ...article, creation_date: "2025-01-01T00:00:00.500Z" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: creation_date:/u,
  );
  assert.throws(
    () =>
      parsePageData(
        { ...article, creation_date: new Date("2025-01-01T00:00:00.500Z") },
        "en/Example.md",
      ),
    /en\/Example\.md: invalid front matter: creation_date:/u,
  );
  assert.throws(
    () =>
      parsePageData({ ...article, creation_date: "2025-01-01T00:00:00+09:00" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: creation_date:/u,
  );
  assert.throws(
    () => parsePageData({ ...article, creation_date: "yesterday" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: creation_date:/u,
  );
});

const redirect = {
  type: "redirect",
  title: "Old Name",
  slug: "Old-name",
  target_slug: "Example",
  language: "ja",
};

test("a redirect parses as stated, with no defaults added", () => {
  assert.deepEqual(parsePageData(redirect, "ja/Old-name.md"), redirect);
});

test("a redirect's language may be empty, the elided form", () => {
  // The schema also accepts the elided empty form, as written in the
  // metadata table.
  assert.deepEqual(parsePageData({ ...redirect, language: "" }, "ja/Old-name.md"), {
    ...redirect,
    language: "",
  });
});

test("rejects a redirect without a target, or with extra keys", () => {
  const { target_slug: _target, ...noTarget } = redirect;
  assert.throws(
    () => parsePageData(noTarget, "ja/Old-name.md"),
    /ja\/Old-name\.md: invalid front matter: target_slug:/u,
  );
  assert.throws(
    () => parsePageData({ ...redirect, author: "yuuki" }, "ja/Old-name.md"),
    /Unrecognized key/u,
  );
});

test("a special page parses with or without a language", () => {
  const special = { type: "special", title: "About", slug: "About" };
  assert.deepEqual(parsePageData(special, "en/About.md"), special);
  assert.deepEqual(parsePageData({ ...special, language: "en" }, "en/About.md"), {
    ...special,
    language: "en",
  });
  assert.throws(
    () => parsePageData({ ...special, listed: true }, "en/About.md"),
    /Unrecognized key/u,
  );
});

test("the rejection names the file, the field and every issue", () => {
  assert.throws(
    () => parsePageData({ ...article, title: "", slug: "" }, "en/Example.md"),
    /^Error: en\/Example\.md: invalid front matter: title: [^;]+; slug: /u,
  );
  assert.throws(
    () => parsePageData("just a string", "en/Example.md"),
    /en\/Example\.md: invalid front matter: front matter: /u,
  );
  assert.throws(
    () =>
      parsePageData(
        { ...article, creation_date: new Date("2025-01-01T00:00:00.500Z") },
        "en/Example.md",
      ),
    /creation_date: a date with fractional seconds has no canonical form/u,
  );
});

test("an article may carry no language at all", () => {
  const { language: _language, ...languageless } = article;
  const parsed = parsePageData(languageless, "Example.md");
  assert.equal(parsed.type, "article");
  assert.equal(parsed.type === "article" ? parsed.language : "x", undefined);
});

test("a label is any alphanumeric/underscore word, on every page type", () => {
  assert.deepEqual(parsePageData({ ...article, label: "unlisted" }, "en/Example.md"), {
    ...article,
    label: "unlisted",
    translation: false,
    listed: true,
  });
  assert.deepEqual(parsePageData({ ...redirect, label: "unpublished" }, "ja/Old-name.md"), {
    ...redirect,
    label: "unpublished",
  });
  const special = { type: "special", title: "Home", slug: "Home", label: "unpublished" };
  assert.deepEqual(parsePageData(special, "en/Home.md"), special);
  assert.equal(parsePageData({ ...article, label: "draft" }, "en/Example.md").label, "draft");
  for (const bad of [
    { ...article, label: "two words" },
    { ...redirect, label: "a-b" },
    { ...special, label: "" },
  ]) {
    assert.throws(() => parsePageData(bad, "x.md"), /label:/u);
  }
});
