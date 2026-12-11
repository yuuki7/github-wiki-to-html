import assert from "node:assert/strict";
import { test } from "vitest";
import { parseSiteMetadata, site, siteConfig } from "../../src/site-config.ts";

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
  assert.throws(() => parseSiteMetadata(null), /data\/site\.json:/u);
  assert.throws(() => parseSiteMetadata({ ...fixture, unrecognized: true }), /data\/site\.json:/u);
  assert.throws(() => parseSiteMetadata({ ...fixture, url: "not a URL" }), /data\/site\.json:/u);
  assert.throws(
    () => parseSiteMetadata({ ...fixture, wiki_url: "file:///wiki" }),
    /data\/site\.json:/u,
  );
  assert.throws(
    () => parseSiteMetadata({ ...fixture, url: "https://example.test/?draft=1" }),
    /data\/site\.json:/u,
  );
  assert.throws(
    () =>
      parseSiteMetadata({
        ...fixture,
        wiki_url: "https://github.com/example/wiki#edit",
      }),
    /data\/site\.json:/u,
  );
});

test("site metadata requires one unique language set containing its default", () => {
  assert.throws(() => parseSiteMetadata({ ...fixture, languages: [] }), /data\/site\.json:/u);
  assert.throws(
    () => parseSiteMetadata({ ...fixture, languages: ["ja", "ja"] }),
    /data\/site\.json:/u,
  );
  assert.throws(() => parseSiteMetadata({ ...fixture, languages: ["ja"] }), /data\/site\.json:/u);
});

const rejection = (input: unknown): string => {
  try {
    parseSiteMetadata(input);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error("expected the configuration to be rejected");
};

test("site metadata names the field and the defect", () => {
  for (const url of [
    "https://user:pass@example.test/",
    "https://example.test/?draft=1",
    "https://example.test/#edit",
  ]) {
    const message = rejection({ ...fixture, url });
    assert.match(message, /"url"/u);
    assert.match(message, /must not contain credentials, a query, or a fragment/u);
  }
  const duplicates = rejection({ ...fixture, languages: ["en", "en"] });
  assert.match(duplicates, /"languages"[\s\S]*must not contain duplicates/u);
  const noDefault = rejection({ ...fixture, languages: ["ja"] });
  assert.match(noDefault, /"languages"[\s\S]*must include the default language/u);
});

test("site metadata accepts http and https, and no other scheme", () => {
  assert.equal(
    parseSiteMetadata({ ...fixture, url: "http://example.test" }).url,
    "http://example.test",
  );
  assert.equal(
    parseSiteMetadata({ ...fixture, wiki_url: "http://example.test" }).wikiUrl,
    "http://example.test",
  );
  assert.throws(
    () => parseSiteMetadata({ ...fixture, url: "ftp://example.test" }),
    /data\/site\.json:/u,
  );
  assert.throws(
    () => parseSiteMetadata({ ...fixture, wiki_url: "mailto:someone@example.test" }),
    /data\/site\.json:/u,
  );
});
