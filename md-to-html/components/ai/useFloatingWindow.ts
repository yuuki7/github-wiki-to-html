"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { resolveEffectivePlacement } from "../../lib/frame/frame-placement";
import {
  dragWindow,
  emptyArrangement,
  isTap,
  resizeWindow,
  standingRect,
  takeSize,
  type ScreenKind,
  type TapPoint,
  type WindowArrangement,
  type WindowPlace,
  type WindowRect,
} from "../../lib/frame/window-arrangement";
import type { AiPlacement } from "../../lib/types";

const zeroRect: WindowRect = { left: 0, top: 0, width: 0, height: 0 };

function subscribeToViewport(onStoreChange: () => void): () => void {
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
}

function viewportSnapshot(): string {
  return `${window.innerWidth}x${window.innerHeight}`;
}

function subscribeToDir(onStoreChange: () => void): () => void {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["dir"],
  });
  return () => observer.disconnect();
}

// Owns the floating window's geometry and the gesture that puts it away.
// Chat state and the docked panel stay outside this hook.
export function useFloatingWindow(
  placement: AiPlacement,
  narrowScreen: boolean,
  setPlacement: (placement: AiPlacement) => void,
) {
  const [arrangement, setArrangement] =
    useState<WindowArrangement>(emptyArrangement);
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
  const effectivePlacement = resolveEffectivePlacement(placement, narrowScreen);

  // The viewport, kept by the browser itself and read as an
  // external store: the snapshot is the size as a string, so
  // an unchanged size is the same snapshot. The server's
  // snapshot is null — the window does not stand there.
  const viewportSize = useSyncExternalStore(
    subscribeToViewport,
    viewportSnapshot,
    () => null,
  );
  const viewportParts = viewportSize?.split("x");
  const viewport =
    viewportParts === undefined
      ? null
      : {
          width: Number(viewportParts[0]),
          height: Number(viewportParts[1]),
        };

  // Take the default size exactly once, when the window
  // first stands: an adjustment during render, in the shape
  // React prescribes for state that follows a prop. takeSize
  // keeps a size already taken, so the adjustment settles on
  // the next drawing and writes nothing more.
  if (
    effectivePlacement === "floating" &&
    arrangement.size === null &&
    viewport !== null
  ) {
    setArrangement(takeSize(arrangement, viewport, screenKind));
  }

  const shownRect =
    viewport === null
      ? zeroRect
      : standingRect(arrangement, viewport, screenKind, rtl);

  // A quick, stationary press on the page puts the floating window away.
  // Interactive controls, the window itself, and an already-open drawer own
  // their presses and are never treated as a page tap.
  useEffect(() => {
    if (effectivePlacement !== "floating") return;

    let tapStart: TapPoint | null = null;
    let menuStoodAtPress = false;

    const eligible = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      if (target.closest(".ai-assistant__window")) return false;
      if (target.closest(".sidebar-drawer__popup")) return false;
      if (
        target.closest(
          "a[href], button, input, textarea, select, summary, label",
        )
      ) {
        return false;
      }
      if (narrowScreen && !target.closest(".main, .header")) {
        return false;
      }
      return true;
    };

    const onPointerDown = (event: PointerEvent) => {
      menuStoodAtPress = !!document.querySelector(".sidebar-drawer__popup");
      if (event.button !== 0 || !eligible(event.target)) {
        tapStart = null;
        return;
      }
      tapStart = {
        x: event.clientX,
        y: event.clientY,
        scrollY: window.scrollY,
        time: Date.now(),
      };
    };

    const onPointerUp = (event: PointerEvent) => {
      const start = tapStart;
      tapStart = null;
      if (!start || !eligible(event.target)) return;
      const end: TapPoint = {
        x: event.clientX,
        y: event.clientY,
        scrollY: window.scrollY,
        time: Date.now(),
      };
      if (!isTap(start, end) || menuStoodAtPress) return;
      setPlacement("minimized");
    };

    const onPointerCancel = () => {
      tapStart = null;
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("pointercancel", onPointerCancel);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [effectivePlacement, narrowScreen, setPlacement]);

  return {
    effectivePlacement,
    shownRect,
    dragTo(place: WindowPlace) {
      setArrangement((previous) => dragWindow(previous, place));
    },
    resizeTo(rect: WindowRect) {
      setArrangement((previous) => resizeWindow(previous, rect));
    },
  };
}
