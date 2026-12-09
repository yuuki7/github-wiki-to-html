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

export function parseSavedWidth(raw: string | null): number | null {
  return raw === null ? null : savedWidthSchema.parse(raw);
}

export function computeTargetAiPanelWidth(
  savedWidth: number | null,
  viewportWidth: number,
  articleColumnWidthPx: number,
): number {
  if (savedWidth !== null && Number.isFinite(savedWidth) && savedWidth > 0) {
    return savedWidth;
  }
  return Math.max(MIN_AI_PANEL_WIDTH, viewportWidth - articleColumnWidthPx);
}

export function doesSidebarFit(
  aiPanelWidthPx: number,
  viewportWidth: number,
  sidebarPlusArticleWidthPx: number,
): boolean {
  return aiPanelWidthPx > 0 && aiPanelWidthPx + sidebarPlusArticleWidthPx <= viewportWidth;
}
