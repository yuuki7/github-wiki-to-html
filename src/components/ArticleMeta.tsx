import type { ReactNode } from "react";
import { languageNameIn } from "../i18n/language";
import { uiFor } from "../i18n/ui";
import { formatArticleDates } from "../page-data/article-dates";
import { defaultLanguage } from "../site-config";
import type { ArticleMetaProps } from "../view/article-meta.ts";

// An article's byline: author, creation and modification dates, and for a
// translation the note saying so with a link to the original. The date row
// also carries the AI launcher at its right end (see ArticleView).

export default function ArticleMeta({
  author,
  creationDate,
  modifiedDate,
  language,
  translation,
  children,
}: ArticleMetaProps & { children?: ReactNode }) {
  const locale = language ?? defaultLanguage;
  const ui = uiFor(locale);
  const formatted = formatArticleDates({ creationDate, modifiedDate }, locale);

  return (
    <>
      <p className="relative mt-2 pe-11 text-sm text-gray-500">
        <span>
          {ui.byline} {author}
        </span>
        {" · "}
        <time dateTime={creationDate} title={creationDate}>
          {formatted.created}
        </time>
        {modifiedDate !== undefined && formatted.modified !== undefined && (
          <>
            {" · "}
            <time data-modified dateTime={modifiedDate} title={modifiedDate}>
              {formatted.modified}
            </time>
          </>
        )}
        {children}
      </p>

      {translation && (
        <p className="mt-2 text-sm text-gray-500">
          {ui.translationNotice(languageNameIn(locale, translation.originalLanguage))}{" "}
          <a href={translation.originalHref}>{ui.originalArticle}</a>
        </p>
      )}
    </>
  );
}
