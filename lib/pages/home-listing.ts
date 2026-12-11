import { languageNameInNominative } from "../i18n/language.ts";
import { uiFor } from "../i18n/ui.ts";
import { defaultLanguage, site, supportedLanguages } from "../site-config.ts";
import { absoluteUrl, homeHref, pageHref } from "../routing/urls.ts";
import type { AlternateLink } from "../routing/urls.ts";
import type { ArticleEntry, PageEntry } from "../pipeline/content.ts";

// One article as the home page's sidebar lists it.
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

// One language's home page, apart from its rendered body: the
// article list for its sidebar, the other languages' homes for
// the switcher and hreflang, and the footer's edit label — a
// translation's names the original's language. Pure data, so
// the unit tests can pin it without the renderer.
export const homeListing = (entries: PageEntry[], lang: string): HomeListing => {
  const ui = uiFor(lang);

  const listedPages = entries
    .filter(
      (p): p is ArticleEntry =>
        p.data.kind === "article" && p.data.language === lang && (p.data.listed ?? true),
    )
    .sort((a, b) => Temporal.Instant.compare(b.data.creation_date, a.data.creation_date))
    .map((entry) => ({
      title: entry.data.title,
      href: pageHref(lang, entry.data.slug, entry.data.translation ?? false),
    }));

  // The other languages' home pages, for the switcher and
  // hreflang: the site's declared languages, in code order.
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
