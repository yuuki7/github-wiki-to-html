// The design's contracts in a real browser: Tailwind and the typography
// plugin's defaults (65ch prose, the md breakpoint, layer order), pinned to
// the rendered page so a break fails here, not at a reader. Measured as
// computed style and geometry, never screenshot pixels.

import type { Page } from "@playwright/test";
export const near = (a: number, b: number, by = 2) => Math.abs(a - b) <= by;

// Width of `chs` characters in the type of `selector`, measured on a probe
// inside it: a ch is the width of the type it is measured in, so every
// measure here is taken in its own type.
export const measureCh = (page: Page, targetSelector: string, chCount: number): Promise<number> =>
  page.evaluate(
    ({ selector, chs }) => {
      const host = document.querySelector(selector);
      if (host === null) {
        throw new Error(`no element matches ${selector}`);
      }
      const probe = document.createElement("div");
      probe.style.width = `${chs}ch`;
      probe.style.visibility = "hidden";
      host.appendChild(probe);
      const { width } = probe.getBoundingClientRect();
      probe.remove();
      return width;
    },
    { selector: targetSelector, chs: chCount },
  );

type StyleProperty =
  | "animationName"
  | "backgroundColor"
  | "borderBottomColor"
  | "borderBottomWidth"
  | "borderCollapse"
  | "borderLeftColor"
  | "borderLeftWidth"
  | "borderRadius"
  | "borderTopColor"
  | "borderTopWidth"
  | "boxShadow"
  | "clipPath"
  | "color"
  | "display"
  | "fontFamily"
  | "fontSize"
  | "height"
  | "lineHeight"
  | "listStyleType"
  | "marginLeft"
  | "marginTop"
  | "maxHeight"
  | "overflowY"
  | "paddingLeft"
  | "paddingRight"
  | "paddingTop"
  | "position"
  | "rowGap"
  | "width"
  | "zIndex";

export const computed = (
  page: Page,
  targetSelector: string,
  property: StyleProperty,
): Promise<string> => {
  const cssPropertyName = property.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
  return page.evaluate(
    ({ selector, cssProperty }) => {
      const element = document.querySelector(selector);
      if (element === null) {
        throw new Error(`no element matches ${selector}`);
      }
      return getComputedStyle(element).getPropertyValue(cssProperty);
    },
    { selector: targetSelector, cssProperty: cssPropertyName },
  );
};

// A colour as an rgb() string. Tailwind v4 states its palette in oklch,
// serialized as lab() in computed style; drawing it through a canvas reads it
// back in sRGB, the terms the expectations use.
export const rgbOf = (
  page: Page,
  targetSelector: string,
  styleProperty: StyleProperty,
): Promise<string> =>
  page.evaluate(
    ({ selector, property }) => {
      const element = document.querySelector(selector);
      if (element === null) {
        throw new Error(`no element matches ${selector}`);
      }
      const cssProperty = property.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext("2d");
      if (context === null) {
        throw new Error("no 2d context");
      }
      context.fillStyle = getComputedStyle(element).getPropertyValue(cssProperty);
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      const alpha = Math.round((a! / 255) * 100) / 100;
      return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },
    { selector: targetSelector, property: styleProperty },
  );
