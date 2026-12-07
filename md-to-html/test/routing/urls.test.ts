import assert from "node:assert/strict";
import { test } from "vitest";
import site from "../../../data/site.json" with { type: "json" };
import {
  absoluteUrl,
  escapeUrlPath,
  homeHref,
  pageHref,
} from "../../lib/routing/urls.ts";

// The URL builders are the one spelling every link, canonical
// URL and sitemap entry shares, so their rules are pinned
// here directly: an original lives at the root, a translation
// under its language, the default language's home is the
// root itself, and a slug is escaped as one path segment.

test("escapeUrlPath leaves a plain slug and escapes a segment", () => {
  assert.equal(escapeUrlPath("Bear-arithmetic"), "Bear-arithmetic");
  assert.equal(escapeUrlPath("A B?"), "A%20B%3F");
  assert.equal(escapeUrlPath("くま"), "%E3%81%8F%E3%81%BE");
});

test("pageHref puts an original at the root and a translation under its language", () => {
  assert.equal(pageHref("en", "Bear"), "/Bear");
  assert.equal(pageHref("ja", "Bear", true), "/ja/Bear");
  assert.equal(pageHref("ja", "Bear", false), "/Bear");
  assert.equal(pageHref("en", "A B"), "/A%20B");
});

test("homeHref is the root for the default language only", () => {
  assert.equal(homeHref(site.language), "/");
  assert.equal(homeHref("ja"), "/ja");
});

test("absoluteUrl joins the site URL, and the root is the bare site URL", () => {
  assert.equal(absoluteUrl("/"), site.url);
  assert.equal(absoluteUrl("/Bear"), `${site.url}/Bear`);
  assert.equal(absoluteUrl("/ja/Bear"), `${site.url}/ja/Bear`);
});

test("escapeUrlPath escapes a slash: a slug is one segment, never two", () => {
  assert.equal(escapeUrlPath("a/b"), "a%2Fb");
  assert.equal(escapeUrlPath(""), "");
  assert.equal(escapeUrlPath("100%"), "100%25");
});

test("pageHref escapes a translation's slug under its language", () => {
  assert.equal(pageHref("de", "A B", true), "/de/A%20B");
  assert.equal(pageHref("de", "A B"), "/A%20B");
});
