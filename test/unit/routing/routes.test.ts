import assert from "node:assert/strict";
import { test } from "vitest";
import { assertComplete } from "../../../src/pipeline/content.ts";
import { pageHref } from "../../../src/routing/urls.ts";
import {
  type Route,
  buildRouteTable,
  pathsForLanguage,
  redirectRootLanguage,
  routeFor,
  servedPaths,
} from "../../../src/routing/routes.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";
import type { SiteConfig } from "../../../src/site-config.ts";

// The route table, built from a fixture corpus: the URL
// scheme's rules pinned as properties of a table the test
// itself constructs. No test here reads the generated
// content — data/md/ exists only after a build, and a test
// that needs a build first is a test that fails in every
// fresh worktree.

const config: SiteConfig = {
  name: "Fixture",
  defaultLanguage: "en",
  supportedLanguages: ["ar", "de", "en", "ja"],
};

const article = (
  slug: string,
  language: string,
  extra: { translation?: boolean; original_language?: string } = {},
): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  data: {
    kind: "article",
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

// One original and its translations in every other fixture
// language: a complete page, as assertComplete requires.
const completePage = (slug: string, originalLanguage: string): PageEntry[] =>
  config.supportedLanguages.map((language) =>
    language === originalLanguage
      ? article(slug, language)
      : translation(slug, language, originalLanguage),
  );

const special = (slug: string, language: string): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  data: { kind: "special", title: slug, slug, language },
  body: "",
});

const redirect = (slug: string, targetSlug: string, language: string): PageEntry => ({
  id: `${language}/${slug}`,
  filePath: `${language}/${slug}.md`,
  data: {
    kind: "redirect",
    title: slug,
    slug,
    target_slug: targetSlug,
    language,
  },
  body: "",
});

// The fixture corpus: homes in every language; originals in
// the default language, in Japanese, and in Arabic; an
// article whose slug is a language code; and redirects of
// every shape the scheme distinguishes.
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
      language === config.defaultLanguage ? routeFor(table, []) : routeFor(table, [language]);
    assert.deepEqual(route, { type: "home", lang: language });
  }
});

test("the default language's code at the root redirects to the root", () => {
  const route = routeFor(table, [config.defaultLanguage]);
  assert.equal(route?.type, "stub");
  assert.equal(route?.type === "stub" ? route.redirectTo : null, "/");
  assert.equal(route?.type === "stub" ? route.title : null, config.name);
});

test("routeFor finds nothing outside the table", () => {
  assert.equal(routeFor(table, ["no-such-page"]), undefined);
  assert.equal(routeFor(table, ["ja", "no-such-page"]), undefined);
  assert.equal(routeFor(table, ["no-such", "page", "here"]), undefined);
  assert.equal(routeFor(table, ["fr", "Hello"]), undefined);
});

test("routeFor decodes a segment once, and a malformed one serves nothing", () => {
  assert.equal(routeFor(table, ["Hello"])?.type, "article");
  // Next.js delivers params percent-encoded; a slug with a space
  // arrives as one segment with %20, decoded back to the slug.
  assert.equal(
    routeFor(table, ["%E6%97%A5%E6%9C%AC%E8%AA%9E%E3%81%AE%E8%A8%98%E4%BA%8B"])?.type,
    "article",
  );
  // Not a valid escape: an answer of not-found, never a throw.
  assert.equal(routeFor(table, ["a%"]), undefined);
  assert.equal(routeFor(table, ["%E6%97"]), undefined);
});

test("routeFor decodes percent-encoded segments exactly once", () => {
  const encoded = encodeURIComponent("日本語の記事");
  assert.equal(routeFor(table, [encoded]), routeFor(table, ["日本語の記事"]));
  assert.equal(routeFor(table, ["ja", encoded]), routeFor(table, ["ja", "日本語の記事"]));
  // Twice-encoded is a different, unknown slug: the decode
  // happens once, at this boundary, and no more.
  assert.equal(routeFor(table, [encodeURIComponent(encoded)]), undefined);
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
    const root = routeFor(table, [slug]);
    assert.equal(root?.type, "article", slug);
    assert.equal(root?.lang, language, slug);
    const prefixed = routeFor(table, [language, slug]);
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
      const route = routeFor(table, [language, "Hello"]);
      assert.equal(route?.type, "article", language);
      assert.equal(route?.lang, language);
      assert.equal(
        route?.type === "article" && route.entry.data.kind === "article"
          ? route.entry.data.translation
          : null,
        true,
        language,
      );
    }
  }
});

test("a home wins its path over an article whose slug is a language code", () => {
  assert.deepEqual(routeFor(table, ["ja"]), { type: "home", lang: "ja" });
  // The article is still served in its translations, and its
  // own prefixed form redirects to the code-less URL — which
  // the home now owns. The reserved path wins; that is the
  // scheme's stated rule, pinned here so it cannot change
  // silently.
  assert.equal(routeFor(table, ["ja", "ja"])?.type, "article");
  const stub = routeFor(table, ["en", "ja"]);
  assert.equal(stub?.type, "stub");
  assert.equal(stub?.type === "stub" ? stub.redirectTo : null, "/ja");
});

test("a redirect's root form serves its own language's version", () => {
  const english = routeFor(table, ["Old-hello"]);
  assert.equal(english?.type, "article");
  assert.equal(english?.lang, "en");
  assert.equal(english?.type === "article" ? english.entry.data.kind : null, "redirect");
  const japanese = routeFor(table, ["旧挨拶"]);
  assert.equal(japanese?.type, "article");
  assert.equal(japanese?.lang, "ja");
});

test("a redirect's prefixed own-language form redirects to the root form", () => {
  const stub = routeFor(table, ["ja", "旧挨拶"]);
  assert.equal(stub?.type, "stub");
  assert.equal(stub?.type === "stub" ? stub.redirectTo : null, pageHref("ja", "旧挨拶"));
});

test("a redirect's other languages serve those languages' versions", () => {
  for (const language of ["ar", "de", "ja"]) {
    const route = routeFor(table, [language, "Old-hello"]);
    assert.equal(route?.type, "article", language);
    assert.equal(route?.lang, language);
  }
});

test("a redirect in an undeclared language falls back to the target's own", () => {
  // "Ancien" was the French name of Hello; French is not a
  // declared language, so the root form serves the original.
  const root = routeFor(table, ["Ancien"]);
  assert.equal(root?.type, "article");
  assert.equal(root?.lang, "en");
  assert.equal(routeFor(table, ["fr", "Ancien"]), undefined);
  for (const language of ["ar", "de", "ja"]) {
    assert.equal(routeFor(table, [language, "Ancien"])?.lang, language);
  }
});

test("a redirect claims only paths no page already serves", () => {
  const withLosingRedirect = buildRouteTable(
    [...fixtureEntries, redirect("Hello", "日本語の記事", "en")],
    config,
  );
  assert.deepEqual([...withLosingRedirect.entries()], [...table.entries()]);
});

test("pathsForLanguage partitions the whole table by language", () => {
  const all = config.supportedLanguages.flatMap((language) =>
    pathsForLanguage(table, language).map((segments) => segments.join("/")),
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
      entry.filePath === "ja/Hello.md" && entry.data.kind === "article"
        ? {
            ...entry,
            data: { ...entry.data, original_language: "not a code" },
          }
        : entry,
    ),
    // A redirect's language is the old page's, not a translation
    // language: it is never warned about.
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

// The table's shape, stated once as data: every path the
// fixture corpus serves, with the kind of thing served
// there. A change to the URL scheme shows up here as a
// diff a reader can judge, not as a property quietly
// re-derived from the code under test.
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
  // The default language's home stands at the root, whose segment
  // list is empty; splitting "" would give one empty segment.
  assert.ok(
    pathsForLanguage(table, config.defaultLanguage).some((segments) => segments.length === 0),
  );
});

test("the root of an old name is served in the language it had, when known", () => {
  const supported = ["ar", "de", "en", "ja"];
  // The old name's language is the target's own.
  assert.equal(redirectRootLanguage("en", "en", supported), "en");
  // It is another declared language: the old URL named that version.
  assert.equal(redirectRootLanguage("ja", "en", supported), "ja");
  // It is undeclared: the root serves the target's original.
  assert.equal(redirectRootLanguage("fr", "en", supported), "en");
  // It is empty (META.md leaves it out when it matches the target).
  assert.equal(redirectRootLanguage("", "en", supported), "en");
});
