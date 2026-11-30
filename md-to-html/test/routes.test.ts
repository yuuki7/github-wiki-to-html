import assert from "node:assert/strict";
import test from "node:test";
import { defaultLanguage, pageHref, supportedLanguages } from "../lib/i18n.ts";
import {
  pathsForLanguage,
  routeFor,
  routeTable,
  servedPaths,
} from "../lib/routes.ts";

// The route table, read from the site's real content: these
// tests pin the URL scheme's rules as properties of the
// whole table, not of any one page.

test("every declared language has a home route", () => {
  for (const language of supportedLanguages) {
    const route =
      language === defaultLanguage
        ? routeFor([])
        : routeFor([language]);
    assert.deepEqual(route, { type: "home", lang: language });
  }
});

test("the default language's code at the root redirects to the root", () => {
  const route = routeFor([defaultLanguage]);
  assert.equal(route?.type, "stub");
  assert.equal(route?.type === "stub" ? route.redirectTo : null, "/");
});

test("routeFor finds nothing outside the table", () => {
  assert.equal(routeFor(["no-such-page"]), undefined);
  assert.equal(routeFor(["ja", "no-such-page"]), undefined);
  assert.equal(routeFor(["no-such", "page", "here"]), undefined);
});

test("routeFor decodes percent-encoded segments exactly once", () => {
  const encodedKey = [...routeTable().keys()].find((key) =>
    /[^\x00-\x7F]/.test(key),
  );
  assert.ok(encodedKey, "the site has a non-ASCII path to test with");
  const raw = encodedKey === "" ? [] : encodedKey.split("/");
  const encoded = raw.map((segment) => encodeURIComponent(segment));
  assert.equal(routeFor(encoded), routeFor(raw));
});

test("a two-segment route is in its first segment's language", () => {
  for (const [path, route] of routeTable()) {
    const segments = path.split("/");
    if (segments.length === 2) {
      assert.equal(route.lang, segments[0], path);
    }
  }
});

test("an article route's last segment is the page's own slug", () => {
  for (const [path, route] of routeTable()) {
    if (route.type !== "article") continue;
    const segments = path === "" ? [] : path.split("/");
    assert.equal(segments[segments.length - 1], route.entry.data.slug, path);
  }
});

test("every stub redirects to a root-relative path", () => {
  for (const [path, route] of routeTable()) {
    if (route.type !== "stub") continue;
    assert.ok(route.redirectTo.startsWith("/"), path);
    assert.notEqual(route.redirectTo, `/${path}`, path);
  }
});

test("an original in another language redirects from its prefixed form", () => {
  const original = [...routeTable().entries()].find(
    ([path, route]) =>
      route.type === "article" &&
      route.lang !== defaultLanguage &&
      path !== "" &&
      !path.includes("/"),
  );
  assert.ok(original, "the site has a root-level original to test with");
  const [slug, route] = original;
  if (route.type !== "article") return;
  const prefixed = routeFor([route.lang, slug]);
  assert.equal(prefixed?.type, "stub");
  assert.equal(
    prefixed?.type === "stub" ? prefixed.redirectTo : null,
    pageHref(route.lang, slug),
  );
});

test("pathsForLanguage partitions the whole table by language", () => {
  const all = supportedLanguages.flatMap((language) =>
    pathsForLanguage(language).map((segments) => segments.join("/")),
  );
  assert.equal(all.length, routeTable().size);
  assert.deepEqual([...all].sort(), [...routeTable().keys()].sort());
});

test("servedPaths serves every route in the table", () => {
  const served = servedPaths().map((segments) => segments.join("/"));
  assert.equal(new Set(served).size, served.length, "no path served twice");
  assert.deepEqual([...served].sort(), [...routeTable().keys()].sort());
});
