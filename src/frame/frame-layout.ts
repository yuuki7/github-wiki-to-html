// Pure layout calculations for the docked AI panel and left sidebar.
// Extracted from useFrameLayout so the sizing judgements can be tested
// without a browser DOM.

import { z } from "zod";

export const ARTICLE_COLUMN_CH = 74;
export const SIDEBAR_PLUS_ARTICLE_CH = 107;
export const MIN_AI_PANEL_WIDTH = 320;

// The reader's stored panel width, as it is consumed: the
// string the layout wrote, read as the number it names.
// A string that names no number reads as NaN, which the
// sizing calculation below rejects like any other
// unusable width — the reading Number() always gave.
const savedWidthSchema = z.string().transform((raw) => Number(raw));

export const parseSavedWidth = (raw: string | null): number | null =>
  raw === null ? null : savedWidthSchema.parse(raw);

export const computeTargetAiPanelWidth = (
  savedWidth: number | null,
  viewportWidth: number,
  articleColumnWidthPx: number,
): number => {
  if (savedWidth !== null && Number.isFinite(savedWidth) && savedWidth > 0) {
    return savedWidth;
  }
  return Math.max(MIN_AI_PANEL_WIDTH, viewportWidth - articleColumnWidthPx);
};

export const doesSidebarFit = (
  aiPanelWidthPx: number,
  viewportWidth: number,
  sidebarPlusArticleWidthPx: number,
): boolean => aiPanelWidthPx > 0 && aiPanelWidthPx + sidebarPlusArticleWidthPx <= viewportWidth;
