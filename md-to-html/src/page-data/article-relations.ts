import { supportedLanguages } from "../site-config.ts";
import { pageHref } from "../routing/urls.ts";
import type { ArticleEntry, PageEntry } from "../pipeline/content.ts";
import type { AlternateLink } from "../routing/urls.ts";

export interface ArticleRelations {
  isRedirect: boolean;
  originalLanguage: string | undefined;
  articleLinks: AlternateLink[];
  targetHref: string | undefined;
  isTranslation: boolean;
}

// An entry's language relationships: original language, per-language links
// (none for redirects), and a redirect's target.
export const articleRelations = (
  entry: PageEntry,
  entries: PageEntry[],
  lang: string,
): ArticleRelations => {
  const isRedirect = entry.data.kind === "redirect";

  // Original language: original_language when recorded, else the entry's
  // own.
  const originalLanguage =
    entry.data.kind === "article"
      ? (entry.data.original_language ?? entry.data.language)
      : undefined;

  // For non-redirects, links to every supported language (original at the
  // root, translations under their code) for switcher and hreflang;
  // redirects get none.
  const articleLinks = isRedirect
    ? []
    : supportedLanguages.map((language) => ({
        language,
        href: pageHref(language, entry.data.slug, language !== originalLanguage),
      }));

  const targetSlug = entry.data.kind === "redirect" ? entry.data.target_slug : undefined;
  const targetOriginal =
    targetSlug === undefined
      ? undefined
      : entries.find(
          (e): e is ArticleEntry =>
            e.data.kind === "article" && e.data.slug === targetSlug && !e.data.translation,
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
    isTranslation: entry.data.kind === "article" && (entry.data.translation ?? false),
  };
};
