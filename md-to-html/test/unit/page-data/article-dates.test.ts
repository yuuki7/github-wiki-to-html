import assert from "node:assert/strict";
import { test } from "vitest";
import { articleDateVisibility, formatArticleDates } from "../../../src/page-data/article-dates.ts";

test("no modification date means nothing to show", () => {
  assert.deepEqual(articleDateVisibility({ creationDate: "2025-01-01T00:00:00Z" }), {
    showModified: false,
    sameDay: false,
  });
});

test("an unchanged date is not shown twice", () => {
  const dates = {
    creationDate: "2025-01-01T00:00:00Z",
    modifiedDate: "2025-01-01T00:00:00Z",
  };
  assert.equal(articleDateVisibility(dates).showModified, false);
});

test("dates on different UTC days are shown as dates alone", () => {
  const dates = {
    creationDate: "2025-01-01T10:00:00Z",
    modifiedDate: "2025-01-02T10:00:00Z",
  };
  assert.deepEqual(articleDateVisibility(dates), { showModified: true, sameDay: false });
  const formatted = formatArticleDates(dates, "en");
  assert.equal(formatted.created, "January 1, 2025");
  assert.equal(formatted.modified, "January 2, 2025");
});

test("dates on the same UTC day both carry their time", () => {
  const dates = {
    creationDate: "2025-01-01T10:00:00Z",
    modifiedDate: "2025-01-01T18:30:00Z",
  };
  assert.deepEqual(articleDateVisibility(dates), { showModified: true, sameDay: true });
  const formatted = formatArticleDates(dates, "en");
  assert.match(formatted.created, /^January 1, 2025 \d{1,2}:00 AM$/u);
  assert.ok(formatted.modified);
  assert.match(formatted.modified, /^January 1, 2025 \d{1,2}:30 PM$/u);
});

test("the day is the UTC day, whatever offset the instant is written with", () => {
  // 2025-01-02T00:30+09:00 is still 2025-01-01 in UTC, the day the other
  // date falls on — and earlier than it: sameDay does not look at order.
  const dates = {
    creationDate: "2025-01-01T23:00:00Z",
    modifiedDate: "2025-01-02T00:30:00+09:00",
  };
  assert.equal(articleDateVisibility(dates).sameDay, true);
});

test("a missing modified date formats only the creation date", () => {
  const formatted = formatArticleDates({ creationDate: "2025-01-01T00:00:00Z" }, "en");
  assert.deepEqual(formatted, { created: "January 1, 2025" });
});

test("the dates are worded in the article's language", () => {
  const dates = { creationDate: "2025-01-01T00:00:00Z" };
  assert.equal(formatArticleDates(dates, "ja").created, "2025年1月1日");
  assert.equal(formatArticleDates(dates, "de").created, "1. Januar 2025");
});
