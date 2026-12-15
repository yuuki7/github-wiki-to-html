import assert from "node:assert/strict";
import { test } from "vitest";
import { type LinkRoutes, rerouteLinks } from "../../../src/pipeline/links.ts";

// A translation is GFM translated from the converted page, so its internal
// links still name the original's language. The rerouting reads the routes
// of the translation's language.
const routes: LinkRoutes = new Map([
  ["Bear", "/ja"],
  ["Apple", ""],
  ["日本語", "/ja"],
]);
const languages = ["en", "ja"];

test("a page link takes the translation's route", () => {
  assert.equal(rerouteLinks("[Bear](/Bear)", routes, languages), "[Bear](/ja/Bear)");
  // No version in the translation's language: the root original.
  assert.equal(rerouteLinks("[Apple](/Apple)", routes, languages), "[Apple](/Apple)");
});

test("an already-prefixed link is read by its slug, and an anchor is kept", () => {
  assert.equal(rerouteLinks("[Bear](/en/Bear)", routes, languages), "[Bear](/ja/Bear)");
  assert.equal(rerouteLinks("[Bear](/Bear#math)", routes, languages), "[Bear](/ja/Bear#math)");
});

test("an escaped slug is read and written in the one spelling", () => {
  const href = `/${encodeURIComponent("日本語")}`;
  assert.equal(
    rerouteLinks(`[x](${href})`, routes, languages),
    `[x](/ja/${encodeURIComponent("日本語")})`,
  );
});

test("external, fragment, asset and multi-segment URLs are left alone", () => {
  const body = [
    "[a](https://example.test/Bear)",
    "[b](#section)",
    "[c](/assets/kuma.png)",
    "[d](/a/b)",
    "[e](relative.md)",
  ].join(" ");
  assert.equal(rerouteLinks(body, routes, languages), body);
});

test("code is not a link, and everything but the destination is kept as written", () => {
  const body = '```\n[Bear](/Bear)\n```\n\n`[Bear](/Bear)` and **[Bear](/Bear "t")**';
  assert.equal(
    rerouteLinks(body, routes, languages),
    '```\n[Bear](/Bear)\n```\n\n`[Bear](/Bear)` and **[Bear](/ja/Bear "t")**',
  );
});

test("a raw HTML anchor is not rerouted", () => {
  const body = '<a href="/Bear">Bear</a>';
  assert.equal(rerouteLinks(body, routes, languages), body);
});

test("a malformed percent-encoding is left as written, not a crash", () => {
  assert.equal(rerouteLinks("[x](/100%)", routes, languages), "[x](/100%)");
  assert.equal(rerouteLinks("[x](/Bear%zz)", routes, languages), "[x](/Bear%zz)");
});

test("a query string rides along with the rerouted page", () => {
  assert.equal(rerouteLinks("[Bear](/Bear?x=1)", routes, languages), "[Bear](/ja/Bear?x=1)");
  assert.equal(
    rerouteLinks("[Bear](/Bear?x=1#math)", routes, languages),
    "[Bear](/ja/Bear?x=1#math)",
  );
  assert.equal(rerouteLinks("[Apple](/Apple?x=1)", routes, languages), "[Apple](/Apple?x=1)");
});

test("a link to an unknown slug is left exactly as written", () => {
  assert.equal(rerouteLinks("[x](/ja/Unknown)", routes, languages), "[x](/ja/Unknown)");
  assert.equal(rerouteLinks("[x](/Unknown%20Page)", routes, languages), "[x](/Unknown%20Page)");
});

test("reference-style links and images are rerouted at their definition", () => {
  const body = "[Bear][b] and ![alt][b]\n\n[b]: /Bear";
  assert.equal(rerouteLinks(body, routes, languages), "[Bear][b] and ![alt][b]\n\n[b]: /ja/Bear");
  const titled = '[Bear][b]\n\n[b]: </Bear> "the title"';
  assert.equal(rerouteLinks(titled, routes, languages), '[Bear][b]\n\n[b]: </ja/Bear> "the title"');
});

test("an image destination is rerouted like a link's", () => {
  assert.equal(rerouteLinks("![alt](/Bear)", routes, languages), "![alt](/ja/Bear)");
  assert.equal(rerouteLinks("![alt](/Apple)", routes, languages), "![alt](/Apple)");
});

test("a title or link text containing ]( does not misplace the destination", () => {
  assert.equal(rerouteLinks('[x](/Bear "a ]( b")', routes, languages), '[x](/ja/Bear "a ]( b")');
  assert.equal(rerouteLinks("[`a ]( b`](/Bear)", routes, languages), "[`a ]( b`](/ja/Bear)");
});

test("a destination with balanced parentheses is one destination", () => {
  const parenRoutes: LinkRoutes = new Map([["Bear_(x)", "/ja"]]);
  assert.equal(rerouteLinks("[x](/Bear_(x))", parenRoutes, languages), "[x](/ja/Bear_(x))");
});
