import assert from "node:assert/strict";
import { test } from "vitest";
import { parseSiteMetadata, site, siteConfig } from "../lib/site-config.ts";

const fixture = {
  name: "Fixture",
  url: "https://example.test/",
  wiki_url: "https://github.com/example/wiki/",
  language: "en",
  languages: ["ja", "en"],
};

test("site metadata is normalized once at the validated configuration boundary", () => {
  assert.deepEqual(parseSiteMetadata(fixture), {
    name: "Fixture",
    url: "https://example.test",
    wikiUrl: "https://github.com/example/wiki",
    language: "en",
    languages: ["en", "ja"],
  });
  assert.deepEqual(siteConfig, {
    name: site.name,
    defaultLanguage: site.language,
    supportedLanguages: [...site.languages],
  });
});

test("site metadata rejects missing, unknown, or malformed configuration", () => {
  assert.throws(() => parseSiteMetadata(null), /data\/site\.json:/);
  assert.throws(
    () => parseSiteMetadata({ ...fixture, unrecognized: true }),
    /data\/site\.json:/,
  );
  assert.throws(
    () => parseSiteMetadata({ ...fixture, url: "not a URL" }),
    /data\/site\.json:/,
  );
  assert.throws(
    () => parseSiteMetadata({ ...fixture, wiki_url: "file:///wiki" }),
    /data\/site\.json:/,
  );
  assert.throws(
    () =>
      parseSiteMetadata({ ...fixture, url: "https://example.test/?draft=1" }),
    /data\/site\.json:/,
  );
  assert.throws(
    () =>
      parseSiteMetadata({
        ...fixture,
        wiki_url: "https://github.com/example/wiki#edit",
      }),
    /data\/site\.json:/,
  );
});

test("site metadata requires one unique language set containing its default", () => {
  assert.throws(
    () => parseSiteMetadata({ ...fixture, languages: [] }),
    /data\/site\.json:/,
  );
  assert.throws(
    () => parseSiteMetadata({ ...fixture, languages: ["ja", "ja"] }),
    /data\/site\.json:/,
  );
  assert.throws(
    () => parseSiteMetadata({ ...fixture, languages: ["ja"] }),
    /data\/site\.json:/,
  );
});
