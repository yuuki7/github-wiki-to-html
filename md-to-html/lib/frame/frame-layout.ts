// Pure layout calculations for the docked AI panel and left sidebar.
// Extracted from useFrameLayout so the sizing judgements can be tested
// without a browser DOM.

export const ARTICLE_COLUMN_CH = 74;
export const SIDEBAR_PLUS_ARTICLE_CH = 107;
export const MIN_AI_PANEL_WIDTH = 320;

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
  return (
    aiPanelWidthPx > 0 &&
    aiPanelWidthPx + sidebarPlusArticleWidthPx <= viewportWidth
  );
}
