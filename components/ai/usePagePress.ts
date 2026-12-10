"use client";

import { useEffect } from "react";
import type { FrameEvent } from "../../lib/frame/frame-machine";
import type { AiPlacement } from "../../lib/frame/frame-machine.ts";

// The page's presses, for the floating window's dismissal: a quick,
// stationary press on the page puts the window away. Which presses
// begin and end a tap is judged here, where the targets are;
// whether the press in flight is one is the machine's judgement,
// from the points it is given.
//
// Interactive controls, the window itself, and an already-open
// drawer own their presses and are never treated as a page tap.
export const usePagePress = (
  send: (event: FrameEvent) => void,
  effectivePlacement: AiPlacement,
  narrowScreen: boolean,
): void => {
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
};
