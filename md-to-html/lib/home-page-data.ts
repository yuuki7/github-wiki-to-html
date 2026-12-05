import type { ReactNode } from "react";
import { site } from "./site-config.ts";
import { getEntries, specialPage } from "./content.ts";
import { renderEntry } from "./render-entry.ts";
import { languageNameInNominative, uiFor, type UiStrings } from "./i18n.ts";
import { absoluteUrl, homeHref, pageHref } from "./urls.ts";
import { defaultLanguage, supportedLanguages } from "./site-config.ts";
import type {
  AlternateLink,
  ArticleEntry,
  ListedPage,
  PageEntry,
} from "./types.ts";
import { footerData, type FooterData } from "./page-data-shared.ts";

export interface HomePageData {
  ui: UiStrings;
  languageLinks: AlternateLink[];
  canonical: string;
  xDefaultHref: string;
  listedPages: ListedPage[];
  footer: FooterData;
  body: ReactNode;
  hasMath: boolean;
}

// One language's home page: the article list for its sidebar,
// its own body (the Home special page), and its footer — its
// edit link names the original's language when the home page
// is itself a translation.
async function computeHomePageData(lang: string): Promise<HomePageData> {
  const entries = getEntries();
  const ui = uiFor(lang);

  const home = entries.find(
    (f) =>
      f.data.kind === "special" &&
      f.data.slug === "Home" &&
      f.data.language === lang,
  );

  const listedPages = entries
    .filter(
      (p): p is ArticleEntry =>
        p.data.kind === "article" &&
        p.data.language === lang &&
        (p.data.listed ?? true),
    )
    .sort((a, b) =>
      Temporal.Instant.compare(b.data.creation_date, a.data.creation_date),
    )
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

  const rendered = home ? await renderEntry(home) : undefined;
  return {
    ui,
    languageLinks,
    canonical: absoluteUrl(homeHref(lang)),
    xDefaultHref: absoluteUrl(homeHref(site.language)),
    listedPages,
    footer: await footerData(entries, lang, "Home", editLabel),
    body: rendered?.body,
    hasMath: rendered?.hasMath ?? false,
  };
}

const homeCache = new Map<string, Promise<HomePageData>>();

export function homePageData(lang: string): Promise<HomePageData> {
  let data = homeCache.get(lang);
  if (!data) {
    data = computeHomePageData(lang);
    homeCache.set(lang, data);
  }
  return data;
}
