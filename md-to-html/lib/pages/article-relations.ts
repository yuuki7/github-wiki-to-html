import { supportedLanguages } from "../site-config.ts";
import { pageHref } from "../routing/urls.ts";
import type { AlternateLink, ArticleEntry, PageEntry } from "../types.ts";

export interface ArticleRelations {
  isRedirect: boolean;
  originalLanguage: string | undefined;
  articleLinks: AlternateLink[];
  targetHref: string | undefined;
  isTranslation: boolean;
}

// The language relationships one article entry carries, derived
// from itself and the whole collection: the original language,
// this page in every supported language, and — for a redirect —
// the target in the language the stub serves. Pure data, so the
// layout and the page can both use it without rendering first,
// and the unit tests can pin it without the renderer.
export function articleRelations(
  entry: PageEntry,
  entries: PageEntry[],
  lang: string,
): ArticleRelations {
  const isRedirect = entry.data.kind === "redirect";

  // An original's own language is the one it is written in; a
  // translation names the language it was written from.
  const originalLanguage =
    entry.data.kind === "article"
      ? (entry.data.original_language ?? entry.data.language)
      : undefined;

  // The original lives at the root, every translation under its
  // language code. The same list serves the switcher and
  // hreflang, so the two cannot disagree.
  const articleLinks = isRedirect
    ? []
    : supportedLanguages.map((language) => ({
        language,
        href: pageHref(
          language,
          entry.data.slug,
          language !== originalLanguage,
        ),
      }));

  const targetSlug =
    entry.data.kind === "redirect" ? entry.data.target_slug : undefined;
  const targetOriginal =
    targetSlug === undefined
      ? undefined
      : entries.find(
          (e): e is ArticleEntry =>
            e.data.kind === "article" &&
            e.data.slug === targetSlug &&
            !e.data.translation,
        );
  const targetHref =
    targetSlug === undefined
      ? undefined
      : pageHref(lang, targetSlug, lang !== targetOriginal?.data.language);

  return {
    isRedirect,
    originalLanguage,
    articleLinks,
    targetHref,
    isTranslation:
      entry.data.kind === "article" && (entry.data.translation ?? false),
  };
}
