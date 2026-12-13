import type { ReactNode } from "react";
import { languageNameIn } from "../i18n/language";
import { getUiStrings } from "../i18n/ui";
import { formatArticleDates } from "../page-data/article-dates";
import { defaultLanguage } from "../site-config";
import type { ArticleMetaProps } from "../view/article-meta.ts";

// An article's byline: author, dates, and for a translation the note with a
// link to the original. Children sit at the date row's right end, where the
// caller puts the AI launcher.

export default function ArticleMeta({
  author,
  creationDate,
  modifiedDate,
  language,
  translation,
  children,
}: ArticleMetaProps & { children?: ReactNode }) {
  const locale = language ?? defaultLanguage;
  const ui = getUiStrings(locale);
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
