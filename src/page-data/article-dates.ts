// Article dates in UTC: date alone, except same-day created/modified
// pairs, which also show the time. Modified shows only when it differs.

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
