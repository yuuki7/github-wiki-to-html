"use client";

import { useCallback, useEffect, useRef } from "react";
import { useSelector } from "@xstate/react";
import type { ActorRefFrom } from "xstate";
import {
  type FrameEvent,
  effectivePlacementOf,
  type frameMachine,
} from "../../frame/frame-machine";
import {
  type ScreenKind,
  type WindowPlace,
  type WindowRect,
  parseArrangement,
  serializeArrangement,
  standingRect,
} from "../../frame/window-arrangement";
import { readLocalStorage, writeLocalStorage } from "../../platform/storage";
import type { AiPlacement } from "../../frame/frame-machine.ts";
import { useDocumentDirection } from "../hooks/useDocumentDirection";
import { useViewportSize } from "../hooks/useViewportSize";
import { usePagePress } from "./usePagePress";

const arrangementStorageKey = "ai-window-arrangement";

// Binds the floating window to the frame machine: arrangement in its
// context, gestures as its events, geometry in pure helpers. Chat state
// stays outside.

export const useFloatingWindow = (
  actorRef: ActorRefFrom<typeof frameMachine>,
  placement: AiPlacement,
  narrowScreen: boolean,
) => {
  const send = useCallback(
    (event: FrameEvent) => {
      actorRef.send(event);
    },
    [actorRef],
  );

  const rtl = useDocumentDirection() === "rtl";
  const viewport = useViewportSize();
  const screenKind: ScreenKind = narrowScreen ? "narrow" : "wide";
  const effectivePlacement = effectivePlacementOf(placement, narrowScreen);

  // The viewport is machine environment too: it supplies the window's
  // default size when the window first stands floating.
  useEffect(() => {
    if (viewport !== null) {
      send({ type: "viewport.changed", viewport });
    }
  }, [viewport, send]);

  const arrangement = useSelector(actorRef, (snapshot) => snapshot.context.arrangement);

  // The arrangement outlives the page: restored once on mount and written
  // back whenever it changes.
  const arrangementRestored = useRef(false);
  useEffect(() => {
    if (arrangementRestored.current) {
      return;
    }
    arrangementRestored.current = true;
    const stored = parseArrangement(readLocalStorage(arrangementStorageKey));
    if (stored) {
      send({ type: "window.arrangementRestored", arrangement: stored });
    }
  }, [send]);
  useEffect(() => {
    // Before any arrangement exists, writing it would erase the stored one
    // on the first render.
    if (arrangement.place === null && arrangement.size === null) {
      return;
    }
    writeLocalStorage(arrangementStorageKey, serializeArrangement(arrangement));
  }, [arrangement]);

  usePagePress(send, effectivePlacement, narrowScreen);

  return {
    effectivePlacement,
    shownRect:
      viewport === null
        ? { left: 0, top: 0, width: 0, height: 0 }
        : standingRect(arrangement, viewport, screenKind, rtl),
    dragStart() {
      send({ type: "window.dragStarted" });
    },
    dragTo(place: WindowPlace) {
      send({ type: "window.dragMoved", place });
    },
    dragStop() {
      send({ type: "window.dragStopped" });
    },
    resizeStart() {
      send({ type: "window.resizeStarted" });
    },
    resizeTo(rect: WindowRect) {
      send({ type: "window.resized", rect });
    },
    resizeStop() {
      send({ type: "window.resizeStopped" });
    },
  };
};
