// How an article's dates are shown, apart from the markup that
// shows them: whether the modification date is worth a line at
// all, and how each date is worded.
//
// A date is shown as the date alone, and the ISO form is in its
// title. The one exception is an article created and last
// modified on the same day: the two dates would read
// identically, so both carry their time as well.
//
// The day a date falls on is its UTC day: the front matter's dates
// are UTC instants, and the reader's zone must not turn one day's
// two dates into two different days.

export interface ArticleDates {
  creationDate: string;
  modifiedDate?: string | undefined;
}

export interface ArticleDateVisibility {
  showModified: boolean;
  sameDay: boolean;
}

const utcDay = (iso: string): string => new Date(iso).toISOString().slice(0, 10);

export const articleDateVisibility = ({
  creationDate,
  modifiedDate,
}: ArticleDates): ArticleDateVisibility => {
  const showModified = modifiedDate !== undefined && modifiedDate !== creationDate;
  return {
    showModified,
    sameDay: showModified && utcDay(modifiedDate) === utcDay(creationDate),
  };
};

export interface FormattedArticleDates {
  created: string;
  modified?: string;
}

// The dates as the reader reads them, in the article's language.
// Every date is shown in UTC, the zone the dates are written in.
export const formatArticleDates = (dates: ArticleDates, locale: string): FormattedArticleDates => {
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
  const { showModified, sameDay } = articleDateVisibility(dates);
  const format = (iso: string): string => {
    const date = new Date(iso);
    return sameDay ? `${dateFmt.format(date)} ${timeFmt.format(date)}` : dateFmt.format(date);
  };

  return {
    created: format(dates.creationDate),
    ...(showModified && dates.modifiedDate !== undefined
      ? { modified: format(dates.modifiedDate) }
      : {}),
  };
};
