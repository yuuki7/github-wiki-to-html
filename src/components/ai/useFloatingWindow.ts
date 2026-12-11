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

// Binds the floating window to the frame's machine: the arrangement is the
// machine's context and the gestures (drag, resize, page press) its events;
// the geometry is the pure window-arrangement. Chat state stays outside.
const arrangementStorageKey = "ai-window-arrangement";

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

  // The viewport is the machine's environment too: the
  // window takes its default size from it when it first
  // stands, which is the machine's to judge.
  useEffect(() => {
    if (viewport !== null) {
      send({ type: "viewport.changed", viewport });
    }
  }, [viewport, send]);

  const arrangement = useSelector(actorRef, (snapshot) => snapshot.context.arrangement);

  // The arrangement outlives the page: restored once after it stands --
  // storage is the browser's, so it cannot be the machine's initial context
  // without a hydration mismatch -- and written back on every move or resize.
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
    // Nothing to keep before there is an arrangement; writing the
    // empty one would erase the stored one on the first render.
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
