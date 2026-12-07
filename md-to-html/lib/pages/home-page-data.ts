import type { ReactNode } from "react";
import { getEntries } from "../pipeline/content.ts";
import { renderEntry } from "../pipeline/render-entry.ts";
import SiteLink from "../../components/SiteLink.ts";
import { uiFor, type UiStrings } from "../i18n/i18n.ts";
import { homeListing } from "./home-listing.ts";
import type { AlternateLink, ListedPage, PageEntry } from "../types.ts";
import { footerData, type FooterData } from "./page-data-shared.ts";

interface HomePageData {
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
async function buildHomePageData(
  entries: PageEntry[],
  lang: string,
): Promise<HomePageData> {
  const ui = uiFor(lang);
  const listing = homeListing(entries, lang);

  const home = entries.find(
    (f) =>
      f.data.kind === "special" &&
      f.data.slug === "Home" &&
      f.data.language === lang,
  );

  const rendered = home ? await renderEntry(home, SiteLink) : undefined;
  return {
    ui,
    languageLinks: listing.languageLinks,
    canonical: listing.canonical,
    xDefaultHref: listing.xDefaultHref,
    listedPages: listing.listedPages,
    footer: await footerData(entries, lang, "Home", listing.editLabel),
    body: rendered?.body,
    hasMath: rendered?.hasMath ?? false,
  };
}

const homeCache = new Map<string, Promise<HomePageData>>();

export function homePageData(lang: string): Promise<HomePageData> {
  let data = homeCache.get(lang);
  if (!data) {
    data = buildHomePageData(getEntries(), lang);
    homeCache.set(lang, data);
  }
  return data;
}
