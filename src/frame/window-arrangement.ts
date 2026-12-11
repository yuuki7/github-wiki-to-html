// The floating AI window's arrangement: where it stands, and how big it
// is. One arrangement serves both screen kinds -- the kind governs the
// page's layout, not the window's place, and a place kept per kind would
// throw the window to the corner at every crossing, a jump, not a move.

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

// Stored form read back: the reader's place and size, or nothing when the
// value is empty or not one (hand-edited, older shape). It outlives the page.
const storedArrangementSchema = z.object({
  place: z.object({ left: z.number(), top: z.number() }).nullable(),
  size: z.object({ width: z.number(), height: z.number() }).nullable(),
});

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

// Margin from the screen's corner: one margin on either screen kind, since
// a margin that changed at the crossing would move the window there.
const windowMargin = 24;

// Default size: fixed 3:4 ratio, bounded by a share of the screen each way
// (~72%), or a barely narrow screen would be covered whole. Width anchors
// (max 384 wide); height follows, and passes to anchor if it must.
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

// Default place: the screen's bottom corner (left in RTL), a margin in. Read
// as the screen stands, never taken once: the crossing is dragged through, and
// a corner fixed at its first moment strands the window short of the final one.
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

// Tap judgement for the gesture that puts the window away: one press, from
// start to end -- within tapMaxDistance and tapMaxMilliseconds, no scroll.
// Which presses are eligible is the caller's, read from the page.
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

// The reader drags the window: the one place is
// written.
export const dragWindow = (
  arrangement: WindowArrangement,
  place: WindowPlace,
): WindowArrangement => ({ ...arrangement, place });

// The reader resizes the window: the one size is
// written, and the place it ends at.
export const resizeWindow = (
  arrangement: WindowArrangement,
  rect: WindowRect,
): WindowArrangement => ({
  place: { left: rect.left, top: rect.top },
  size: { width: rect.width, height: rect.height },
});

// The window's place fitted to the screen for standing: clipped to it, a
// window larger than it cut down. A reading; the arrangement is untouched.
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

// How the window stands: its size (this screen's default until taken) at its
// place, fitted to the screen; an unwritten place is the corner, a written
// one kept exactly, so a round trip out and back restores it.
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
