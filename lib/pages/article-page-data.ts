import type { ReactNode } from "react";
import { getEntries } from "../pipeline/content.ts";
import { memoize } from "../platform/memoize.ts";
import { renderEntry } from "../pipeline/render-entry.ts";
import SiteLink from "../view/SiteLink.ts";
import { languageNameInNominative } from "../i18n/language.ts";
import { type UiStrings, uiFor } from "../i18n/ui.ts";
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

// One article page. A redirect entry carries no page of its
// own — the caller renders the stub instead — so for one,
// only the redirect's own fields are filled.
export const buildArticlePageDataFull = async (
  entry: PageEntry,
  entries: PageEntry[],
  lang: string,
): Promise<ArticlePageDataFull> => {
  const ui = uiFor(lang);
  const base = articleRelations(entry, entries, lang);

  if (base.isRedirect || entry.data.kind !== "article") {
    // A redirect's entry always names its target — the schema
    // requires target_slug — so its href is always here, and
    // the callers turn every other non-article entry away
    // before asking. Anything else reaching this branch is a
    // broken entry: fail, rather than invent a destination
    // for the reader.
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

  // The footer's edit link: a translation's names the language
  // its original is written in.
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

// One article page per entry and language, however many layers ask
// for it: the entry is the same object everywhere, and the language
// is the route's.
export const articlePageDataFull = memoize(
  (entry: PageEntry, lang: string) => buildArticlePageDataFull(entry, getEntries(), lang),
  (entry, lang) => `${lang}/${entry.id}`,
);
