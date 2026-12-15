// The route table over a hand-built fixture corpus, with assertComplete
// and redirectRootLanguage: the URL scheme pinned on entries this test
// constructs, with no generated content behind it.

import assert from "node:assert/strict";
import { test } from "vitest";
import { assertComplete } from "../../../src/pipeline/content.ts";
import { pageHref } from "../../../src/routing/urls.ts";
import {
  type Route,
  buildRouteTable,
  getLanguagePaths,
  redirectRootLanguage,
  findRoute,
  servedPaths,
} from "../../../src/routing/routes.ts";
import type { PageData, PageEntry } from "../../../src/pipeline/content.ts";
import type { SiteConfig } from "../../../src/site-config.ts";

const config: SiteConfig = {
  name: "Fixture",
  defaultLanguage: "en",
  supportedLanguages: ["ar", "de", "en", "ja"],
};

const article = (
  slug: string,
  language: string,
  extra: { translation?: boolean; original_language?: string; label?: PageData["label"] } = {},
): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  assetDir: language,
  data: {
    type: "article",
    title: slug,
    slug,
    author: "fixture",
    creation_date: "2025-01-01T00:00:00Z",
    modified_date: "2025-01-01T00:00:00Z",
    language,
    ...extra,
  },
  body: "",
});

const translation = (slug: string, language: string, originalLanguage: string): PageEntry =>
  article(slug, language, {
    translation: true,
    original_language: originalLanguage,
  });

// One original and its translations in every other fixture language: a
// complete page, as assertComplete requires. originalLanguage is one of
// the declared languages.
const completePage = (slug: string, originalLanguage: string): PageEntry[] =>
  config.supportedLanguages.map((language) =>
    language === originalLanguage
      ? article(slug, language)
      : translation(slug, language, originalLanguage),
  );

const special = (slug: string, language: string): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  assetDir: language,
  data: { type: "special", title: slug, slug, language },
  body: "",
});

const redirect = (slug: string, targetSlug: string, language: string): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  assetDir: language,
  data: {
    type: "redirect",
    title: slug,
    slug,
    target_slug: targetSlug,
    language,
  },
  body: "",
});

// The fixture corpus: homes in every language; originals in the default
// language, Japanese and Arabic; an article whose slug is a language code;
// redirects in the default, another declared, and an undeclared language.
const fixtureEntries: PageEntry[] = [
  ...config.supportedLanguages.map((language) => special("Home", language)),
  ...completePage("Hello", "en"),
  ...completePage("日本語の記事", "ja"),
  ...completePage("مرحبا", "ar"),
  ...completePage("ja", "en"),
  redirect("Old-hello", "Hello", "en"),
  redirect("旧挨拶", "Hello", "ja"),
  redirect("Ancien", "Hello", "fr"),
];

const table = buildRouteTable(fixtureEntries, config);

test("the fixture corpus is complete", () => {
  assertComplete(fixtureEntries, config);
});

test("every declared language has a home route", () => {
  for (const language of config.supportedLanguages) {
    const route =
      language === config.defaultLanguage ? findRoute(table, []) : findRoute(table, [language]);
    assert.deepEqual(route, { type: "home", lang: language });
  }
});

test("the default language's code at the root redirects to the root", () => {
  const route = findRoute(table, [config.defaultLanguage]);
  assert.equal(route?.type, "stub");
  assert.equal(route?.type === "stub" ? route.redirectTo : null, "/");
  assert.equal(route?.type === "stub" ? route.title : null, config.name);
});

test("findRoute finds nothing outside the table", () => {
  assert.equal(findRoute(table, ["no-such-page"]), undefined);
  assert.equal(findRoute(table, ["ja", "no-such-page"]), undefined);
  assert.equal(findRoute(table, ["no-such", "page", "here"]), undefined);
  assert.equal(findRoute(table, ["fr", "Hello"]), undefined);
});

test("findRoute decodes a segment once, and a malformed one serves nothing", () => {
  assert.equal(findRoute(table, ["Hello"])?.type, "article");
  // Params arrive percent-encoded: the Japanese slug as one segment,
  // decoded back to the slug.
  assert.equal(
    findRoute(table, ["%E6%97%A5%E6%9C%AC%E8%AA%9E%E3%81%AE%E8%A8%98%E4%BA%8B"])?.type,
    "article",
  );
  assert.equal(findRoute(table, ["a%"]), undefined);
  assert.equal(findRoute(table, ["%E6%97"]), undefined);
});

test("findRoute decodes percent-encoded segments exactly once", () => {
  const encoded = encodeURIComponent("日本語の記事");
  assert.equal(findRoute(table, [encoded]), findRoute(table, ["日本語の記事"]));
  assert.equal(findRoute(table, ["ja", encoded]), findRoute(table, ["ja", "日本語の記事"]));
  assert.equal(findRoute(table, [encodeURIComponent(encoded)]), undefined);
});

test("a two-segment route is in its first segment's language", () => {
  for (const [path, route] of table) {
    const segments = path.split("/");
    if (segments.length === 2) {
      assert.equal(route.lang, segments[0], path);
    }
  }
});

test("an article route's last segment is the page's own slug", () => {
  for (const [path, route] of table) {
    if (route.type === "article") {
      const segments = path === "" ? [] : path.split("/");
      assert.equal(segments[segments.length - 1], route.entry.data.slug, path);
    }
  }
});

test("every stub redirects to a root-relative path", () => {
  for (const [path, route] of table) {
    if (route.type === "stub") {
      assert.ok(route.redirectTo.startsWith("/"), path);
      assert.notEqual(route.redirectTo, `/${path}`, path);
    }
  }
});

test("an original lives at the root, and its prefixed form redirects there", () => {
  for (const [slug, language] of [
    ["Hello", "en"],
    ["日本語の記事", "ja"],
    ["مرحبا", "ar"],
  ] as const) {
    const root = findRoute(table, [slug]);
    assert.equal(root?.type, "article", slug);
    assert.equal(root?.lang, language, slug);
    const prefixed = findRoute(table, [language, slug]);
    assert.equal(prefixed?.type, "stub", slug);
    assert.equal(
      prefixed?.type === "stub" ? prefixed.redirectTo : null,
      pageHref(language, slug),
      slug,
    );
  }
});

test("a translation lives under its language", () => {
  for (const language of config.supportedLanguages) {
    if (language !== "en") {
      const route = findRoute(table, [language, "Hello"]);
      assert.equal(route?.type, "article", language);
      assert.equal(route?.lang, language);
      assert.equal(
        route?.type === "article" && route.entry.data.type === "article"
          ? route.entry.data.translation
          : null,
        true,
        language,
      );
    }
  }
});

test("a home wins its path over an article whose slug is a language code", () => {
  assert.deepEqual(findRoute(table, ["ja"]), { type: "home", lang: "ja" });
  // Only the ja translation and the en stub are checked here; the ar and
  // de translations stand in the table-shape test below. The home's win
  // is no reservation in the scheme: the stub points at the home's URL.
  assert.equal(findRoute(table, ["ja", "ja"])?.type, "article");
  const stub = findRoute(table, ["en", "ja"]);
  assert.equal(stub?.type, "stub");
  assert.equal(stub?.type === "stub" ? stub.redirectTo : null, "/ja");
});

test("a redirect's root form serves its own language's version", () => {
  const english = findRoute(table, ["Old-hello"]);
  assert.equal(english?.type, "article");
  assert.equal(english?.lang, "en");
  assert.equal(english?.type === "article" ? english.entry.data.type : null, "redirect");
  const japanese = findRoute(table, ["旧挨拶"]);
  assert.equal(japanese?.type, "article");
  assert.equal(japanese?.lang, "ja");
});

test("a redirect's prefixed own-language form redirects to the root form", () => {
  const stub = findRoute(table, ["ja", "旧挨拶"]);
  assert.equal(stub?.type, "stub");
  assert.equal(stub?.type === "stub" ? stub.redirectTo : null, pageHref("ja", "旧挨拶"));
});

test("a redirect's other languages serve those languages' versions", () => {
  for (const language of ["ar", "de", "ja"]) {
    const route = findRoute(table, [language, "Old-hello"]);
    assert.equal(route?.type, "article", language);
    assert.equal(route?.lang, language);
  }
});

test("a redirect in an undeclared language falls back to the target's own", () => {
  // French is undeclared: the root serves the target's original, no
  // fr-prefixed path exists, and declared languages serve theirs.
  const root = findRoute(table, ["Ancien"]);
  assert.equal(root?.type, "article");
  assert.equal(root?.lang, "en");
  assert.equal(findRoute(table, ["fr", "Ancien"]), undefined);
  for (const language of ["ar", "de", "ja"]) {
    assert.equal(findRoute(table, [language, "Ancien"])?.lang, language);
  }
});

test("a redirect claims only paths no page already serves", () => {
  const withLosingRedirect = buildRouteTable(
    [...fixtureEntries, redirect("Hello", "日本語の記事", "en")],
    config,
  );
  assert.deepEqual([...withLosingRedirect.entries()], [...table.entries()]);
});

test("getLanguagePaths partitions the whole table by language", () => {
  const all = config.supportedLanguages.flatMap((language) =>
    getLanguagePaths(table, language).map((segments) => segments.join("/")),
  );
  assert.equal(all.length, table.size);
  assert.deepEqual([...all].sort(), [...table.keys()].sort());
});

test("servedPaths serves every route in the table", () => {
  const served = servedPaths(table, config).map((segments) => segments.join("/"));
  assert.equal(new Set(served).size, served.length, "no path served twice");
  assert.deepEqual([...served].sort(), [...table.keys()].sort());
});

test("two entries claiming one path collide, naming both", () => {
  const entries = [...fixtureEntries, translation("Hello", "ja", "en")];
  assert.throws(
    () => buildRouteTable(entries, config),
    /route collision at \/ja\/Hello: ja\/Hello\.md conflicts with ja\/Hello\.md/u,
  );
});

test("a redirect whose target has no original fails, naming the file", () => {
  const entries = [redirect("Lost", "Nowhere", "en")];
  assert.throws(
    () => buildRouteTable(entries, config),
    /en\/Lost\.md: redirect target Nowhere has no original article/u,
  );
});

test("assertComplete refuses a missing translation, naming every one", () => {
  const entries = fixtureEntries.filter((entry) => entry.filePath !== "ja/Hello.md");
  assert.throws(
    () => assertComplete(entries, config),
    /^Error: missing translations: Hello \(ja\)$/u,
  );
});

test("assertComplete warns about a language that is not a code, and does not fail", () => {
  const entries = [
    ...fixtureEntries.map((entry) =>
      entry.filePath === "ja/Hello.md" && entry.data.type === "article"
        ? {
            ...entry,
            data: { ...entry.data, original_language: "not a code" },
          }
        : entry,
    ),
    // The warning check examines article and special entries only, so a
    // redirect's language is never warned about.
    redirect("With-language", "Hello", "not a code"),
  ];
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (message: string) => warnings.push(message);
  try {
    assertComplete(entries, config);
  } finally {
    console.warn = originalWarn;
  }
  assert.deepEqual(warnings, [
    "ja/Hello.md: original language not a code is not an ISO language code",
  ]);
});

// The table's shape as data: path, type and language only; entry and
// redirect target are not in the shape. A scheme change shows as a diff
// a reader can judge.
test("the fixture table is exactly these routes", () => {
  const shape = [...table.entries()]
    .map(([path, route]: [string, Route]) => `${path} ${route.type} ${route.lang}`)
    .sort();
  assert.deepEqual(shape, [
    " home en",
    "Ancien article en",
    "Hello article en",
    "Old-hello article en",
    "ar home ar",
    "ar/Ancien article ar",
    "ar/Hello article ar",
    "ar/Old-hello article ar",
    "ar/ja article ar",
    "ar/مرحبا stub ar",
    "ar/日本語の記事 article ar",
    "ar/旧挨拶 article ar",
    "de home de",
    "de/Ancien article de",
    "de/Hello article de",
    "de/Old-hello article de",
    "de/ja article de",
    "de/مرحبا article de",
    "de/日本語の記事 article de",
    "de/旧挨拶 article de",
    "en stub en",
    "en/Ancien stub en",
    "en/Hello stub en",
    "en/Old-hello stub en",
    "en/ja stub en",
    "en/مرحبا article en",
    "en/日本語の記事 article en",
    "en/旧挨拶 article en",
    "ja home ja",
    "ja/Ancien article ja",
    "ja/Hello article ja",
    "ja/Old-hello article ja",
    "ja/ja article ja",
    "ja/مرحبا article ja",
    "ja/日本語の記事 stub ja",
    "ja/旧挨拶 stub ja",
    "مرحبا article ar",
    "日本語の記事 article ja",
    "旧挨拶 article ja",
  ]);
});

test("a language's home path is the empty segment list", () => {
  assert.ok(
    getLanguagePaths(table, config.defaultLanguage).some((segments) => segments.length === 0),
  );
});

test("the root of an old name is served in the language it had, when known", () => {
  const supported = ["ar", "de", "en", "ja"];
  assert.equal(redirectRootLanguage("en", "en", supported), "en");
  assert.equal(redirectRootLanguage("ja", "en", supported), "ja");
  assert.equal(redirectRootLanguage("fr", "en", supported), "en");
  assert.equal(redirectRootLanguage("", "en", supported), "en");
});

// The META labels as the site reads them: unlisted is served but kept off
// the lists; unpublished is not served at all, in any of its forms.
test("an unpublished article and its translations get no route", () => {
  const entries = [
    article("Draft", "en", { label: "unpublished" }),
    translation("Draft", "ja", "en"),
  ];
  // The translation entry as readTranslations makes it inherits the label.
  const inherited: PageEntry[] = entries.map((entry) =>
    entry.data.type === "article" && entry.data.translation
      ? { ...entry, data: { ...entry.data, label: "unpublished" } }
      : entry,
  );
  const draftTable = buildRouteTable(inherited, config);
  assert.equal(findRoute(draftTable, ["Draft"]), undefined);
  assert.equal(findRoute(draftTable, ["en", "Draft"]), undefined);
  assert.equal(findRoute(draftTable, ["ja", "Draft"]), undefined);
});

test("an unlisted article is still served", () => {
  const quietTable = buildRouteTable([article("Quiet", "en", { label: "unlisted" })], config);
  assert.equal(findRoute(quietTable, ["Quiet"])?.type, "article");
});

test("an unpublished redirect gets no route, nor a redirect to an unpublished page", () => {
  const unpublishedRedirect: PageEntry = {
    id: "en/Old-draft",
    filePath: "en/Old-draft.md",
    assetDir: "en",
    data: {
      type: "redirect",
      title: "Old draft",
      slug: "Old-draft",
      target_slug: "Hello",
      language: "en",
      label: "unpublished",
    },
    body: "",
  };
  const toDraft = redirect("Old-name", "Draft", "en");
  const labelTable = buildRouteTable(
    [
      ...completePage("Hello", "en"),
      article("Draft", "en", { label: "unpublished" }),
      unpublishedRedirect,
      toDraft,
    ],
    config,
  );
  assert.equal(findRoute(labelTable, ["Old-draft"]), undefined);
  assert.equal(findRoute(labelTable, ["ja", "Old-draft"]), undefined);
  assert.equal(findRoute(labelTable, ["Old-name"]), undefined);
  assert.equal(findRoute(labelTable, ["ja", "Old-name"]), undefined);
});
