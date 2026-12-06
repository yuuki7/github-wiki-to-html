"use client";

import { useEffect, useState } from "react";
import { resolveEffectivePlacement } from "../../lib/frame-placement";
import {
  dragWindow,
  emptyArrangement,
  resizeWindow,
  standingRect,
  takeSize,
  type ScreenKind,
  type WindowArrangement,
  type WindowPlace,
  type WindowRect,
} from "../../lib/window-arrangement";
import type { AiPlacement } from "../../lib/types";

const zeroRect: WindowRect = { left: 0, top: 0, width: 0, height: 0 };

// Owns the floating window's geometry and the gesture that puts it away.
// Chat state and the docked panel stay outside this hook.
export function useFloatingWindow(
  placement: AiPlacement,
  narrowScreen: boolean,
  setPlacement: (placement: AiPlacement) => void,
) {
  const [arrangement, setArrangement] =
    useState<WindowArrangement>(emptyArrangement);
  const [viewport, setViewport] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [rtl, setRtl] = useState(false);

  const screenKind: ScreenKind = narrowScreen ? "narrow" : "wide";
  const effectivePlacement = resolveEffectivePlacement(placement, narrowScreen);

  useEffect(() => {
    const update = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    setRtl(document.documentElement.dir === "rtl");
  }, [effectivePlacement]);

  const shownRect =
    viewport === null
      ? zeroRect
      : standingRect(arrangement, viewport, screenKind, rtl);

  // Take the default size exactly once, when the window first stands.
  useEffect(() => {
    if (effectivePlacement !== "floating") return;
    setArrangement((previous) =>
      takeSize(
        previous,
        { width: window.innerWidth, height: window.innerHeight },
        screenKind,
      ),
    );
  }, [effectivePlacement, screenKind]);

  // A quick, stationary press on the page puts the floating window away.
  // Interactive controls, the window itself, and an already-open drawer own
  // their presses and are never treated as a page tap.
  useEffect(() => {
    if (effectivePlacement !== "floating") return;

    let tapStart: {
      x: number;
      y: number;
      scrollY: number;
      time: number;
    } | null = null;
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
      if (Date.now() - start.time > 500) return;
      if (Math.abs(event.clientX - start.x) > 10) return;
      if (Math.abs(event.clientY - start.y) > 10) return;
      if (window.scrollY !== start.scrollY || menuStoodAtPress) return;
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
