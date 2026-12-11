// One arrangement for both screen kinds, so crossing the breakpoint does
// not relocate the window.

import { z } from "zod";
export interface ScreenSize {
  width: number;
  height: number;
}

export type ScreenKind = "wide" | "narrow";

export interface WindowSize {
  width: number;
  height: number;
}

export interface WindowPlace {
  left: number;
  top: number;
}

export interface WindowRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface WindowArrangement {
  place: WindowPlace | null;
  size: WindowSize | null;
}

export const emptyArrangement: WindowArrangement = {
  place: null,
  size: null,
};

const storedArrangementSchema = z.object({
  place: z.object({ left: z.number(), top: z.number() }).nullable(),
  size: z.object({ width: z.number(), height: z.number() }).nullable(),
});

// Stored arrangement, or null when absent, malformed, or empty.
export const parseArrangement = (raw: string | null): WindowArrangement | null => {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = storedArrangementSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return null;
    }
    const arrangement: WindowArrangement = parsed.data;
    return arrangement.place === null && arrangement.size === null ? null : arrangement;
  } catch {
    return null;
  }
};

export const serializeArrangement = (arrangement: WindowArrangement): string =>
  JSON.stringify(arrangement);

const windowMargin = 24;

// Default size: 3:4; width capped at 384 on wide screens and 72% of the
// width on narrow ones, height at 72%, inside the corner margins.
const screenShare = 0.72;
const maxDefaultWidth = 384;

export const defaultSize = (screen: ScreenSize, kind: ScreenKind): WindowSize => {
  const widest = kind === "narrow" ? Math.round(screen.width * screenShare) : maxDefaultWidth;
  const tallest = Math.round(screen.height * screenShare);
  let width = Math.min(widest, screen.width - windowMargin * 2);
  let height = Math.round((width * 4) / 3);
  const maxHeight = Math.min(tallest, screen.height - windowMargin * 2);
  if (height > maxHeight) {
    height = maxHeight;
    width = Math.round((height * 3) / 4);
  }
  return { width, height };
};

// Default place: bottom corner (left in RTL), one margin in, recomputed
// from the current screen until the reader drags the window; a corner
// fixed mid-crossing would strand it short of the final screen.
export const cornerPlace = (screen: ScreenSize, size: WindowSize, rtl: boolean): WindowPlace => ({
  left: rtl ? windowMargin : screen.width - size.width - windowMargin,
  top: screen.height - size.height - windowMargin,
});

// Takes the default size once, when the window first stands: a size read
// afresh at every drawing would grow and shrink as the reader resizes the
// browser. A size already taken (here or by the reader) is left as it is.
export const takeSize = (
  arrangement: WindowArrangement,
  screen: ScreenSize,
  kind: ScreenKind,
): WindowArrangement => {
  if (arrangement.size !== null) {
    return arrangement;
  }
  return { ...arrangement, size: defaultSize(screen, kind) };
};

// Tap: within the distance limit on each axis and the time limit, with no
// vertical scroll.
const tapMaxDistance = 10;
const tapMaxMilliseconds = 500;

export interface TapPoint {
  x: number;
  y: number;
  scrollY: number;
  time: number;
}

export const isTap = (start: TapPoint, end: TapPoint): boolean =>
  end.time - start.time <= tapMaxMilliseconds &&
  Math.abs(end.x - start.x) <= tapMaxDistance &&
  Math.abs(end.y - start.y) <= tapMaxDistance &&
  end.scrollY === start.scrollY;

export const dragWindow = (
  arrangement: WindowArrangement,
  place: WindowPlace,
): WindowArrangement => ({ ...arrangement, place });

export const resizeWindow = (
  arrangement: WindowArrangement,
  rect: WindowRect,
): WindowArrangement => ({
  place: { left: rect.left, top: rect.top },
  size: { width: rect.width, height: rect.height },
});

export const fitRect = (rect: WindowRect, screen: ScreenSize): WindowRect => {
  const width = Math.min(rect.width, screen.width);
  const height = Math.min(rect.height, screen.height);
  return {
    left: Math.min(Math.max(rect.left, 0), screen.width - width),
    top: Math.min(Math.max(rect.top, 0), screen.height - height),
    width,
    height,
  };
};

// Standing rect: stored size/place or the defaults, fitted to the screen
// without rewriting the arrangement.
export const standingRect = (
  arrangement: WindowArrangement,
  screen: ScreenSize,
  kind: ScreenKind,
  rtl: boolean,
): WindowRect => {
  const size = arrangement.size ?? defaultSize(screen, kind);
  const place = arrangement.place ?? cornerPlace(screen, size, rtl);
  return fitRect({ ...place, ...size }, screen);
};
