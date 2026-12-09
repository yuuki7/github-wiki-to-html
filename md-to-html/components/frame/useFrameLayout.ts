"use client";

import { useCallback, useEffect, useRef } from "react";
import { useSelector } from "@xstate/react";
import type { ActorRefFrom } from "xstate";
import type { Layout, PanelImperativeHandle } from "react-resizable-panels";
import {
  ARTICLE_COLUMN_CH,
  SIDEBAR_PLUS_ARTICLE_CH,
  computeTargetAiPanelWidth,
  doesSidebarFit,
  parseSavedWidth,
} from "../../lib/frame/frame-layout";
import {
  type FrameEvent,
  effectivePlacementOf,
  type frameMachine,
  placementOf,
} from "../../lib/frame/frame-machine";
import { readLocalStorage, writeLocalStorage } from "../../lib/frame/storage";
import { NARROW_SCREEN_QUERY, useMediaQuery } from "../hooks/useMediaQuery";

// The AI panel's id within its group: the layout the
// library reports is a map by panel id, so the frame's
// two files name the panel through this one constant.
export const AI_PANEL_ID = "ai";

const widthStorageKey = "ai-column-width";
const measuredChCache = new Map<number, number>();

const measureCharacters = (characters: number): number => {
  const cached = measuredChCache.get(characters);
  if (cached !== undefined) {
    return cached;
  }
  const probe = document.createElement("div");
  probe.style.cssText = `position: absolute; visibility: hidden; width: ${characters}ch;`;
  document.body.appendChild(probe);
  const width = probe.offsetWidth;
  probe.remove();
  if (width > 0) {
    measuredChCache.set(characters, width);
  }
  return width;
};

// The frame layout's binding to its machine: the screen's
// narrowness and the sidebar's fit are the machine's
// environment, reported here as they change; the panel's
// size follows the placement the machine settles, and the
// reader's column width is kept in storage as it moves.
export const useFrameLayout = (actorRef: ActorRefFrom<typeof frameMachine>) => {
  const send = useCallback(
    (event: FrameEvent) => {
      actorRef.send(event);
    },
    [actorRef],
  );

  const narrowQuery = useMediaQuery(NARROW_SCREEN_QUERY);
  useEffect(() => {
    send({ type: "screen.narrowChanged", narrowScreen: narrowQuery });
  }, [narrowQuery, send]);

  const placement = useSelector(actorRef, (snapshot) => placementOf(snapshot.value));
  const narrowScreen = useSelector(actorRef, (snapshot) => snapshot.context.narrowScreen);
  const sidebarFits = useSelector(actorRef, (snapshot) => snapshot.context.sidebarFits);
  const aiPanelRef = useRef<PanelImperativeHandle>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  const effectivePlacement = effectivePlacementOf(placement, narrowScreen);
  const docked = effectivePlacement === "docked";

  // Keep the panel's size in step with its placement. On its first opening,
  // restore the reader's last width, or use the article's measured column.
  useEffect(() => {
    const panel = aiPanelRef.current;
    if (!panel) {
      return;
    }
    if (!docked) {
      if (!panel.isCollapsed()) {
        panel.collapse();
      }
      return;
    }
    if (!panel.isCollapsed()) {
      return;
    }

    const groupWidth = rowRef.current?.offsetWidth ?? window.innerWidth;
    const savedWidth = parseSavedWidth(readLocalStorage(widthStorageKey));
    const targetWidth = computeTargetAiPanelWidth(
      savedWidth,
      window.innerWidth,
      measureCharacters(ARTICLE_COLUMN_CH),
    );
    panel.resize(`${(targetWidth / groupWidth) * 100}%`);
  }, [docked]);

  const stoodFits = useRef<boolean | null>(null);
  const onLayout = useCallback(
    (layout: Layout) => {
      const row = rowRef.current;
      if (!row) {
        return;
      }

      const aiWidth = ((layout[AI_PANEL_ID] ?? 0) / 100) * row.offsetWidth;
      if (aiWidth > 0) {
        writeLocalStorage(widthStorageKey, String(aiWidth));
      }

      const fixedWidth = measureCharacters(SIDEBAR_PLUS_ARTICLE_CH);
      const fits = doesSidebarFit(aiWidth, window.innerWidth, fixedWidth);
      if (stoodFits.current !== fits) {
        stoodFits.current = fits;
        send({ type: "sidebar.fitChanged", fits });
      }
    },
    [send],
  );

  return {
    aiPanelRef,
    docked,
    effectivePlacement,
    narrowScreen,
    onLayout,
    rowRef,
    sidebarFits,
  };
};
