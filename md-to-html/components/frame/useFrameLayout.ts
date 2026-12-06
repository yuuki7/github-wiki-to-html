"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ImperativePanelHandle } from "react-resizable-panels";
import {
  ARTICLE_COLUMN_CH,
  computeTargetAiPanelWidth,
  doesSidebarFit,
  SIDEBAR_PLUS_ARTICLE_CH,
} from "../../lib/frame/frame-layout";
import { resolveEffectivePlacement } from "../../lib/frame/frame-placement";
import { readLocalStorage, writeLocalStorage } from "../../lib/frame/storage";
import type { AiPlacement } from "../../lib/types";
import { NARROW_SCREEN_QUERY, useMediaQuery } from "../hooks/useMediaQuery";

const widthStorageKey = "ai-column-width";
const measuredChCache = new Map<number, number>();

function measureCharacters(characters: number): number {
  const cached = measuredChCache.get(characters);
  if (cached !== undefined) return cached;
  const probe = document.createElement("div");
  probe.style.cssText = `position: absolute; visibility: hidden; width: ${characters}ch;`;
  document.body.appendChild(probe);
  const width = probe.offsetWidth;
  probe.remove();
  if (width > 0) measuredChCache.set(characters, width);
  return width;
}

export function useFrameLayout(placement: AiPlacement) {
  const narrowScreen = useMediaQuery(NARROW_SCREEN_QUERY);
  const [sidebarFits, setSidebarFits] = useState(false);
  const aiPanelRef = useRef<ImperativePanelHandle>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const effectivePlacement = resolveEffectivePlacement(placement, narrowScreen);
  const docked = effectivePlacement === "docked";

  // Keep the panel's size in step with its placement. On its first opening,
  // restore the reader's last width, or use the article's measured column.
  useEffect(() => {
    const panel = aiPanelRef.current;
    if (!panel) return;
    if (!docked) {
      if (!panel.isCollapsed()) panel.collapse();
      return;
    }
    if (!panel.isCollapsed()) return;

    const groupWidth =
      rowRef.current?.querySelector<HTMLElement>(".dock-row")?.offsetWidth ??
      window.innerWidth;
    const rawSaved = readLocalStorage(widthStorageKey);
    const savedWidth = rawSaved !== null ? Number(rawSaved) : null;
    const targetWidth = computeTargetAiPanelWidth(
      savedWidth,
      window.innerWidth,
      measureCharacters(ARTICLE_COLUMN_CH),
    );
    panel.resize((targetWidth / groupWidth) * 100);
  }, [docked]);

  const onLayout = useCallback((sizes: number[]) => {
    const row = rowRef.current?.querySelector<HTMLElement>(".dock-row");
    if (!row) return;

    const aiWidth = ((sizes[1] ?? 0) / 100) * row.offsetWidth;
    if (aiWidth > 0) {
      writeLocalStorage(widthStorageKey, String(aiWidth));
    }

    const fixedWidth = measureCharacters(SIDEBAR_PLUS_ARTICLE_CH);
    setSidebarFits(doesSidebarFit(aiWidth, window.innerWidth, fixedWidth));
  }, []);

  return {
    aiPanelRef,
    docked,
    effectivePlacement,
    narrowScreen,
    onLayout,
    rowRef,
    sidebarFits,
  };
}
