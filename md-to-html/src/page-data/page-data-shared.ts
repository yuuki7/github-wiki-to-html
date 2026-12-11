import type { ReactNode } from "react";
import { defaultLanguage, site } from "../site-config.ts";
import { specialPage } from "../pipeline/content.ts";
import { renderEntry } from "../pipeline/render-entry.ts";
import SiteLink from "../view/SiteLink.ts";
import { escapeUrlPath } from "../routing/urls.ts";
import type { PageEntry } from "../pipeline/content.ts";

export interface FooterData {
  body: ReactNode;
  editHref: string;
  editLabel: string;
}

// Footer body from the _Footer special page, falling back to the default
// language; the edit link points at the slug's wiki page.
export const footerData = async (
  entries: PageEntry[],
  lang: string,
  editSlug: string,
  editLabel: string,
): Promise<FooterData> => {
  const fragment = specialPage(entries, "_Footer", lang, defaultLanguage);
  return {
    body: fragment ? (await renderEntry(fragment, SiteLink)).body : undefined,
    editHref: `${site.wikiUrl}/${escapeUrlPath(editSlug)}`,
    editLabel,
  };
};
