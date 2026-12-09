import type { ReactNode } from "react";
import { languageNameIn } from "../lib/i18n/language";
import { uiFor } from "../lib/i18n/ui";
import { defaultLanguage } from "../lib/site-config";
import type { ArticleMetaProps } from "../lib/types";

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

  const dateFmt = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeFmt = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  // A date is shown as the date alone, and the ISO form is in
  // its title. The one exception is an article created and last
  // modified on the same day: the two dates would read
  // identically, so both carry their time as well.
  const utcDay = (iso: string) => {
    const date = new Date(iso);
    return `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
  };
  const showModified = modifiedDate !== undefined && modifiedDate !== creationDate;
  const sameDay = showModified && utcDay(modifiedDate) === utcDay(creationDate);
  const formatDate = (iso: string) => dateFmt.format(new Date(iso));
  const formatFull = (iso: string) =>
    `${dateFmt.format(new Date(iso))} ${timeFmt.format(new Date(iso))}`;
  const format = (iso: string) => (sameDay ? formatFull(iso) : formatDate(iso));

  return (
    <>
      <p className="relative mt-2 pe-11 text-sm text-gray-500">
        <span>
          {uiFor(locale).byline} {author}
        </span>
        {" · "}
        <time dateTime={creationDate} title={creationDate}>
          {format(creationDate)}
        </time>
        {showModified && (
          <>
            {" · "}
            <time data-modified dateTime={modifiedDate} title={modifiedDate}>
              {format(modifiedDate)}
            </time>
          </>
        )}
        {children}
      </p>

      {translation && (
        <p className="mt-2 text-sm text-gray-500">
          {uiFor(locale).translationNotice(languageNameIn(locale, translation.originalLanguage))}{" "}
          <a href={translation.originalHref}>{uiFor(locale).originalArticle}</a>
        </p>
      )}
    </>
  );
}
