import type { ReactNode } from "react";
import { getEntries } from "../pipeline/content.ts";
import { renderEntry } from "../pipeline/render-entry.ts";
import SiteLink from "../../components/SiteLink.ts";
import { type UiStrings, uiFor } from "../i18n/ui.ts";
import { homeListing } from "./home-listing.ts";
import type { AlternateLink, ListedPage, PageEntry } from "../types.ts";
import { type FooterData, footerData } from "./page-data-shared.ts";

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
const buildHomePageData = async (entries: PageEntry[], lang: string): Promise<HomePageData> => {
  const ui = uiFor(lang);
  const listing = homeListing(entries, lang);

  const home = entries.find(
    (f) => f.data.kind === "special" && f.data.slug === "Home" && f.data.language === lang,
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
};

const homeCache = new Map<string, Promise<HomePageData>>();

export const homePageData = (lang: string): Promise<HomePageData> => {
  let data = homeCache.get(lang);
  if (!data) {
    data = buildHomePageData(getEntries(), lang);
    homeCache.set(lang, data);
  }
  return data;
};
