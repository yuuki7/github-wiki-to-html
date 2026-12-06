import type { ReactNode } from "react";
import { getEntries } from "./content.ts";
import { renderEntry } from "./render-entry.ts";
import { languageNameInNominative, uiFor, type UiStrings } from "./i18n.ts";
import { absoluteUrl, pageHref } from "./urls.ts";
import { supportedLanguages } from "./site-config.ts";
import type { Heading } from "./markdown.ts";
import type {
  AlternateLink,
  ArticleEntry,
  ArticleMetaProps,
  PageEntry,
} from "./types.ts";
import { footerData, type FooterData } from "./page-data-shared.ts";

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

interface ArticlePageRelations {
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
// layout and the page can both use it without rendering first.
function articlePageData(
  entry: PageEntry,
  entries: PageEntry[],
  lang: string,
): ArticlePageRelations {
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

// One article page. A redirect entry carries no page of its
// own — the caller renders the stub instead — so for one,
// only the redirect's own fields are filled.
async function computeArticlePageDataFull(
  entry: PageEntry,
  lang: string,
): Promise<ArticlePageDataFull> {
  const entries = getEntries();
  const ui = uiFor(lang);
  const base = articlePageData(entry, entries, lang);

  if (base.isRedirect || entry.data.kind !== "article") {
    // A redirect's entry always names its target — the schema
    // requires target_slug — so its href is always here, and
    // the callers turn every other non-article entry away
    // before asking. Anything else reaching this branch is a
    // broken entry: fail, rather than invent a destination
    // for the reader.
    const targetHref = base.targetHref;
    if (targetHref === undefined) {
      throw new Error(
        `${entry.id}: non-article entry without a redirect target`,
      );
    }
    return {
      isRedirect: true,
      targetHref,
    };
  }

  const rendered = await renderEntry(entry);

  // The footer's edit link: a translation's names the language
  // its original is written in.
  const editLabel = base.isTranslation
    ? ui.editPageFrom(
        languageNameInNominative(lang, base.originalLanguage ?? lang),
      )
    : ui.editPage;

  return {
    ui,
    isRedirect: false,
    articleLinks: base.articleLinks,
    canonical: absoluteUrl(
      pageHref(lang, entry.data.slug, entry.data.translation ?? false),
    ),
    meta: {
      author: entry.data.author,
      creationDate: entry.data.creation_date,
      modifiedDate: entry.data.modified_date,
      language: entry.data.language,
      ...(base.isTranslation
        ? {
            translation: {
              originalLanguage: base.originalLanguage ?? lang,
              originalHref: pageHref(
                base.originalLanguage ?? lang,
                entry.data.slug,
              ),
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
}

const articleCache = new Map<string, Promise<ArticlePageDataFull>>();

export function articlePageDataFull(
  entry: PageEntry,
  lang: string,
): Promise<ArticlePageDataFull> {
  const key = `${lang}/${entry.id}`;
  let data = articleCache.get(key);
  if (!data) {
    data = computeArticlePageDataFull(entry, lang);
    articleCache.set(key, data);
  }
  return data;
}
