import type { ReactNode } from "react";
import { languageNameIn } from "../lib/i18n/language";
import { uiFor } from "../lib/i18n/ui";
import { formatArticleDates } from "../lib/pages/article-dates";
import { defaultLanguage } from "../lib/site-config";
import type { ArticleMetaProps } from "../lib/view/article-meta.ts";

// An article's byline: its author, its creation and last
// modification dates, and, for a translation, the note that
// says so, with a link to the original. The date row also
// carries the AI assistant's launcher, at its right end —
// the article page's place for it, where the home page's
// is the title's right end (see ArticleView).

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
