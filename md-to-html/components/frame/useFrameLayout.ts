"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ImperativePanelHandle } from "react-resizable-panels";
import type { AiPlacement } from "../../lib/types";

const widthStorageKey = "ai-column-width";
const narrowScreenQuery = "(max-width: 60rem)";

function measureCharacters(characters: number): number {
  const probe = document.createElement("div");
  probe.style.cssText = `position: absolute; visibility: hidden; width: ${characters}ch;`;
  document.body.appendChild(probe);
  const width = probe.offsetWidth;
  probe.remove();
  return width;
}

export function useFrameLayout(placement: AiPlacement) {
  const [narrowScreen, setNarrowScreen] = useState(false);
  const [sidebarFits, setSidebarFits] = useState(false);
  const aiPanelRef = useRef<ImperativePanelHandle>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const effectivePlacement: AiPlacement =
    placement === "docked" && narrowScreen ? "floating" : placement;
  const docked = effectivePlacement === "docked";

  useEffect(() => {
    const query = window.matchMedia(narrowScreenQuery);
    const update = () => setNarrowScreen(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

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
    const savedWidth = Number(window.localStorage.getItem(widthStorageKey));
    const targetWidth =
      Number.isFinite(savedWidth) && savedWidth > 0
        ? savedWidth
        : Math.max(320, window.innerWidth - measureCharacters(74));
    panel.resize((targetWidth / groupWidth) * 100);
  }, [docked]);

  const onLayout = useCallback((sizes: number[]) => {
    const row = rowRef.current?.querySelector<HTMLElement>(".dock-row");
    if (!row) return;

    const aiWidth = ((sizes[1] ?? 0) / 100) * row.offsetWidth;
    if (aiWidth > 0) {
      window.localStorage.setItem(widthStorageKey, String(aiWidth));
    }

    const fixedWidth = measureCharacters(107);
    setSidebarFits(aiWidth > 0 && aiWidth + fixedWidth <= window.innerWidth);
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
