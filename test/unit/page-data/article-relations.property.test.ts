import assert from "node:assert/strict";
import { test } from "vitest";
import fc from "fast-check";
import { articleRelations } from "../../../src/page-data/article-relations.ts";
import { escapeUrlPath, pageHref } from "../../../src/routing/urls.ts";
import { supportedLanguages } from "../../../src/site-config.ts";
import type { PageEntry } from "../../../src/pipeline/content.ts";

// Properties of an article's language relations, over
// generated entries: the relations are read by the layout
// and the page from the same function so the switcher and
// the hreflang links cannot disagree; these pin the shape
// of that reading for every entry of the generated kinds —
// a link per declared language, the original at the root
// and the translations under their codes, and a redirect's
// target named in the language the stub serves.

const slugArb = fc
  .string({ minLength: 1, maxLength: 10 })
  .filter((s) => !s.includes("/") && !s.includes("%"));

const languageArb = fc.constantFrom(...supportedLanguages);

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

test("a non-redirect's links name the page in every declared language", () => {
  fc.assert(
    fc.property(
      slugArb,
      languageArb,
      fc.boolean(),
      fc.option(languageArb, { nil: undefined }),
      (slug, language, translation, originalLanguage) => {
        const entry = article(slug, language, {
          ...(translation ? { translation: true } : {}),
          ...(originalLanguage === undefined ? {} : { original_language: originalLanguage }),
        });
        const relations = articleRelations(entry, [entry], language);
        const own = originalLanguage ?? language;
        assert.equal(relations.isRedirect, false);
        assert.equal(relations.originalLanguage, own);
        assert.equal(relations.isTranslation, translation);
        assert.equal(relations.targetHref, undefined);
        assert.deepEqual(
          relations.articleLinks.map((link) => link.language),
          [...supportedLanguages],
        );
        for (const link of relations.articleLinks) {
          assert.equal(link.href, pageHref(link.language, slug, link.language !== own));
          assert.equal(decodeURIComponent(link.href.split("/").at(-1)!), slug);
          if (link.language === own) {
            assert.equal(link.href, `/${escapeUrlPath(slug)}`);
          } else {
            assert.ok(link.href.startsWith(`/${link.language}/`), link.href);
          }
        }
      },
    ),
  );
});

test("a redirect's target href follows the target's original language", () => {
  fc.assert(
    fc.property(
      slugArb,
      slugArb,
      languageArb,
      languageArb,
      fc.boolean(),
      (slug, targetSlug, lang, targetLanguage, targetExists) => {
        const entry: PageEntry = {
          id: `en/${slug}`,
          filePath: `en/${slug}.md`,
          data: {
            kind: "redirect",
            title: slug,
            slug,
            target_slug: targetSlug,
            language: "en",
          },
          body: "",
        };
        const entries = targetExists ? [article(targetSlug, targetLanguage)] : [];
        const relations = articleRelations(entry, entries, lang);
        assert.equal(relations.isRedirect, true);
        assert.equal(relations.originalLanguage, undefined);
        assert.deepEqual(relations.articleLinks, []);
        assert.equal(relations.isTranslation, false);
        assert.equal(
          relations.targetHref,
          pageHref(lang, targetSlug, !targetExists || lang !== targetLanguage),
        );
        assert.equal(decodeURIComponent(relations.targetHref!.split("/").at(-1)!), targetSlug);
      },
    ),
  );
});
