import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { buildMetadata, jsonLdScript } from "../../../src/page-data/metadata-shared.ts";
import { absoluteUrl } from "../../../src/routing/urls.ts";
import type { AlternateLink } from "../../../src/routing/urls.ts";

// Properties of the shared head builders, over generated
// inputs: the structured data's script body must carry
// the data exactly, with no literal "<" that could close
// the script early; and the Metadata's language record
// must be the alternates it was given, addressed
// absolutely, with the default reading named only when a
// default href was given.

test("the structured data round-trips through its script body, with no literal <", () => {
  fc.assert(
    fc.property(fc.dictionary(fc.string(), fc.jsonValue()), (generated) => {
      // The builders' data is plain JSON-shaped data; the
      // generated value is normalised through one round
      // trip so the property speaks about that shape, not
      // about the generator's own artifacts (-0, a
      // "__proto__" key) that no builder produces.
      const data = JSON.parse(JSON.stringify(generated)) as Record<string, unknown>;
      const body = jsonLdScript(data);
      assert.ok(!body.includes("<"));
      assert.deepEqual(JSON.parse(body), data);
    }),
  );
});

const alternateArb: fc.Arbitrary<AlternateLink> = fc.record({
  language: fc.string({ minLength: 1, maxLength: 8 }).filter((s) => !s.includes("/")),
  href: fc
    .string({ minLength: 1, maxLength: 12 })
    .filter((s) => !s.includes("%"))
    .map((s) => `/${s.replaceAll("/", "-")}`),
});

test("the metadata's languages are the alternates given, addressed absolutely", () => {
  fc.assert(
    fc.property(
      fc.uniqueArray(alternateArb, { selector: (a) => a.language, maxLength: 5 }),
      fc.option(fc.constantFrom("/", "/ja", "/Hello"), { nil: undefined }),
      fc.option(fc.constantFrom("/", "/de", "/%E6%97%A5"), { nil: undefined }),
      fc.option(fc.constantFrom("article", "website"), { nil: undefined }),
      (alternates, canonical, xDefaultHref, ogType) => {
        const metadata = buildMetadata({
          title: "A page",
          alternates,
          canonical,
          ogType: ogType as "article" | "website" | undefined,
          xDefaultHref,
        });
        assert.equal(metadata.title, "A page");
        const languages = new Map(Object.entries(metadata.alternates?.languages ?? {}));
        const expectedKeys = alternates.map((a) => a.language);
        if (xDefaultHref) {
          expectedKeys.push("x-default");
        }
        assert.deepEqual([...languages.keys()].sort(), [...expectedKeys].sort());
        for (const alternate of alternates) {
          assert.equal(languages.get(alternate.language), absoluteUrl(alternate.href));
        }
        if (xDefaultHref) {
          assert.equal(languages.get("x-default"), xDefaultHref);
        }
        if (canonical) {
          assert.equal(metadata.alternates?.canonical, canonical);
        } else {
          assert.equal(metadata.alternates?.canonical, undefined);
        }
        // The Open Graph card stands only with both a type
        // and a canonical URL to name.
        assert.equal(metadata.openGraph !== undefined, Boolean(ogType && canonical));
      },
    ),
  );
});
