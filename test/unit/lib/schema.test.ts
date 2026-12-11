import assert from "node:assert/strict";
import { test } from "vitest";
import { parsePageData } from "../../../lib/github-wiki/schema.ts";

const article = {
  kind: "article",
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
    () => parsePageData({ ...article, kind: "redirect" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter:/u,
  );
});

test("rejects a missing kind and a non-object front matter", () => {
  const { kind: _kind, ...noKind } = article;
  assert.throws(
    () => parsePageData(noKind, "en/Example.md"),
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
  assert.equal(parsed.kind, "article");
  assert.equal(parsed.kind === "article" ? parsed.creation_date : null, "2025-01-01T00:00:00Z");
});

test("rejects dates outside the strict ISO form", () => {
  // Fractional seconds have no canonical form.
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
  // An offset other than Z is not the canonical form.
  assert.throws(
    () =>
      parsePageData({ ...article, creation_date: "2025-01-01T00:00:00+09:00" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: creation_date:/u,
  );
  // Not a date at all.
  assert.throws(
    () => parsePageData({ ...article, creation_date: "yesterday" }, "en/Example.md"),
    /en\/Example\.md: invalid front matter: creation_date:/u,
  );
});

const redirect = {
  kind: "redirect",
  title: "Old Name",
  slug: "Old-name",
  target_slug: "Example",
  language: "ja",
};

test("a redirect parses as stated, with no defaults added", () => {
  assert.deepEqual(parsePageData(redirect, "ja/Old-name.md"), redirect);
});

test("a redirect's language may be empty, the elided form", () => {
  // The redirect row's language is empty when it is the
  // same as the target's (see github-wiki-to-md's META rules).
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
  const special = { kind: "special", title: "About", slug: "About" };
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
  // A non-object has no field to name: the whole front matter is it.
  assert.throws(
    () => parsePageData("just a string", "en/Example.md"),
    /en\/Example\.md: invalid front matter: front matter: /u,
  );
  // The fractional-second rejection says what is wrong with the date.
  assert.throws(
    () =>
      parsePageData(
        { ...article, creation_date: new Date("2025-01-01T00:00:00.500Z") },
        "en/Example.md",
      ),
    /creation_date: a date with fractional seconds has no canonical form/u,
  );
});
