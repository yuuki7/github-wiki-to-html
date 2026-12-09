"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useSelector } from "@xstate/react";
import type { ActorRefFrom } from "xstate";
import {
  type FrameEvent,
  effectivePlacementOf,
  type frameMachine,
} from "../../lib/frame/frame-machine";
import {
  type ScreenKind,
  type ScreenSize,
  type WindowPlace,
  type WindowRect,
  standingRect,
} from "../../lib/frame/window-arrangement";
import type { AiPlacement } from "../../lib/types";

const zeroRect: WindowRect = { left: 0, top: 0, width: 0, height: 0 };

const subscribeToViewport = (onStoreChange: () => void): (() => void) => {
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
};

const viewportSnapshot = (): string => `${window.innerWidth}x${window.innerHeight}`;

const subscribeToDir = (onStoreChange: () => void): (() => void) => {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["dir"],
  });
  return () => observer.disconnect();
};

// The floating window's binding to the frame's machine:
// the arrangement the window stands at is the machine's
// context, and its gestures — the drag and resize the
// surface reports, the presses on the page — are the
// machine's events. The geometry itself is the pure
// window-arrangement the machine calls. Chat state and
// the docked panel stay outside this hook.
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

  // The document's direction, watched where it is written:
  // the language the layout serves sets it, and a change of
  // language is a change of the attribute, which the store
  // observes directly. The server's snapshot is "ltr"; the
  // window does not stand there, so nothing is drawn from it.
  const dir = useSyncExternalStore(
    subscribeToDir,
    () => document.documentElement.dir,
    () => "ltr",
  );
  const rtl = dir === "rtl";

  const screenKind: ScreenKind = narrowScreen ? "narrow" : "wide";
  const effectivePlacement = effectivePlacementOf(placement, narrowScreen);

  // The viewport, kept by the browser itself and read as an
  // external store: the snapshot is the size as a string, so
  // an unchanged size is the same snapshot. The server's
  // snapshot is null — the window does not stand there.
  const viewportSize = useSyncExternalStore(subscribeToViewport, viewportSnapshot, () => null);
  const viewport = useMemo<ScreenSize | null>(() => {
    if (viewportSize === null) {
      return null;
    }
    const parts = viewportSize.split("x");
    return { width: Number(parts[0]), height: Number(parts[1]) };
  }, [viewportSize]);

  // The viewport is the machine's environment too: the
  // window takes its default size from it when it first
  // stands, which is the machine's to judge.
  useEffect(() => {
    if (viewport !== null) {
      send({ type: "viewport.changed", viewport });
    }
  }, [viewport, send]);

  const arrangement = useSelector(actorRef, (snapshot) => snapshot.context.arrangement);

  const shownRect =
    viewport === null ? zeroRect : standingRect(arrangement, viewport, screenKind, rtl);

  // A quick, stationary press on the page puts the floating window away.
  // Interactive controls, the window itself, and an already-open drawer own
  // their presses and are never treated as a page tap. Which presses
  // begin and end a tap is judged here, where the targets are; whether
  // the press in flight is one is the machine's judgement, from the
  // points it is given.
  useEffect(() => {
    if (effectivePlacement !== "floating") {
      return;
    }

    const eligible = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) {
        return false;
      }
      if (target.closest("[data-ai-frame]")) {
        return false;
      }
      if (target.closest("[data-drawer-popup]")) {
        return false;
      }
      if (target.closest("a[href], button, input, textarea, select, summary, label")) {
        return false;
      }
      if (narrowScreen && !target.closest("main, header")) {
        return false;
      }
      return true;
    };

    const onPointerDown = (event: PointerEvent) => {
      const menuStood = document.querySelector("[data-drawer-popup]") !== null;
      if (event.button !== 0 || !eligible(event.target)) {
        send({ type: "page.pressCancelled" });
        return;
      }
      send({
        type: "page.pressStarted",
        point: {
          x: event.clientX,
          y: event.clientY,
          scrollY: window.scrollY,
          time: Date.now(),
        },
        menuStood,
      });
    };

    const onPointerUp = (event: PointerEvent) => {
      send({
        type: "page.pressEnded",
        point: {
          x: event.clientX,
          y: event.clientY,
          scrollY: window.scrollY,
          time: Date.now(),
        },
        eligible: eligible(event.target),
      });
    };

    const onPointerCancel = () => {
      send({ type: "page.pressCancelled" });
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("pointercancel", onPointerCancel);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [effectivePlacement, narrowScreen, send]);

  return {
    effectivePlacement,
    shownRect,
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
