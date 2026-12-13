import type { ReactNode } from "react";
import { getEntries } from "../pipeline/content.ts";
import { memoize } from "../platform/memoize.ts";
import { renderEntry } from "../pipeline/render-entry.ts";
import SiteLink from "../view/SiteLink.ts";
import { languageNameInNominative } from "../i18n/language.ts";
import { type UiStrings, getUiStrings } from "../i18n/ui.ts";
import { articleRelations } from "./article-relations.ts";
import { absoluteUrl, pageHref } from "../routing/urls.ts";
import type { Heading } from "../pipeline/markdown.ts";
import type { PageEntry } from "../pipeline/content.ts";
import type { AlternateLink } from "../routing/urls.ts";
import type { ArticleMetaProps } from "../view/article-meta.ts";
import { type FooterData, footerData } from "./page-data-shared.ts";

export type ArticlePageDataFull =
  | {
      isRedirect: true;
      targetHref: string;
    }
  | {
      ui: UiStrings;
      isRedirect: false;
      articleLinks: AlternateLink[];
      canonical: string;
      meta: ArticleMetaProps;
      xDefaultHref: string | undefined;
      footer: FooterData;
      body: ReactNode;
      headings: Heading[];
      hasMath: boolean;
    };

// Article page data; redirect entries return only their target, for the
// caller to render as a stub.
export const buildArticlePageDataFull = async (
  entry: PageEntry,
  entries: PageEntry[],
  lang: string,
): Promise<ArticlePageDataFull> => {
  const ui = getUiStrings(lang);
  const base = articleRelations(entry, entries, lang);

  if (base.isRedirect || entry.data.kind !== "article") {
    // Only articles and redirects belong here; anything else without a
    // target is a caller bug, so fail.
    const { targetHref } = base;
    if (targetHref === undefined) {
      throw new Error(`${entry.id}: non-article entry without a redirect target`);
    }
    return {
      isRedirect: true,
      targetHref,
    };
  }

  const rendered = await renderEntry(entry, SiteLink);

  const editLabel = base.isTranslation
    ? ui.editPageFrom(languageNameInNominative(lang, base.originalLanguage ?? lang))
    : ui.editPage;

  return {
    ui,
    isRedirect: false,
    articleLinks: base.articleLinks,
    canonical: absoluteUrl(pageHref(lang, entry.data.slug, entry.data.translation ?? false)),
    meta: {
      author: entry.data.author,
      creationDate: entry.data.creation_date,
      modifiedDate: entry.data.modified_date,
      language: entry.data.language,
      ...(base.isTranslation
        ? {
            translation: {
              originalLanguage: base.originalLanguage ?? lang,
              originalHref: pageHref(base.originalLanguage ?? lang, entry.data.slug),
            },
          }
        : {}),
    },
    xDefaultHref: base.originalLanguage
      ? absoluteUrl(pageHref(base.originalLanguage, entry.data.slug))
      : undefined,
    footer: await footerData(entries, lang, entry.data.slug, editLabel),
    body: rendered.body,
    headings: rendered.headings,
    hasMath: rendered.hasMath,
  };
};

// One page per language and entry id, shared by head, shell and page.
export const articlePageDataFull = memoize(
  (entry: PageEntry, lang: string) => buildArticlePageDataFull(entry, getEntries(), lang),
  (entry, lang) => `${lang}/${entry.id}`,
);
