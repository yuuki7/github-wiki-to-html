import { languageNameInNominative } from "../i18n/language.ts";
import { getUiStrings } from "../i18n/ui.ts";
import { defaultLanguage, site, supportedLanguages } from "../site-config.ts";
import { absoluteUrl, homeHref, pageHref } from "../routing/urls.ts";
import type { AlternateLink } from "../routing/urls.ts";
import type { ArticleEntry, PageEntry } from "../pipeline/content.ts";

export interface ListedPage {
  title: string;
  href: string;
}

export interface HomeListing {
  listedPages: ListedPage[];
  languageLinks: AlternateLink[];
  canonical: string;
  xDefaultHref: string;
  editLabel: string;
}

// Home listing: listed articles in this language, newest first, plus
// language links, canonical URLs and the edit label.
export const homeListing = (entries: PageEntry[], lang: string): HomeListing => {
  const ui = getUiStrings(lang);

  const listedPages = entries
    .filter(
      (p): p is ArticleEntry =>
        p.data.type === "article" &&
        p.data.language === lang &&
        (p.data.listed ?? true) &&
        p.data.label !== "unlisted" &&
        p.data.label !== "unpublished",
    )
    .sort((a, b) => Temporal.Instant.compare(b.data.creation_date, a.data.creation_date))
    .map((entry) => ({
      title: entry.data.title,
      href: pageHref(lang, entry.data.slug, entry.data.translation ?? false),
    }));

  // Every declared language's home, own included, for switcher and hreflang.
  const languageLinks = supportedLanguages.map((language) => ({
    language,
    href: homeHref(language),
  }));

  const editLabel =
    lang === defaultLanguage
      ? ui.editPage
      : ui.editPageFrom(languageNameInNominative(lang, defaultLanguage));

  return {
    listedPages,
    languageLinks,
    canonical: absoluteUrl(homeHref(lang)),
    xDefaultHref: absoluteUrl(homeHref(site.language)),
    editLabel,
  };
};
