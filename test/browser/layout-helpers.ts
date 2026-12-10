import type { Page } from "@playwright/test";

// The design's contracts, in a real browser. The design
// is Tailwind's and the typography plugin's defaults —
// the 65ch prose column, the md breakpoint where the
// layout stacks, the layers' order — and this file pins
// those statements to the rendered page, so a change
// that breaks one fails here rather than reaching a
// reader. What is measured is computed style and
// geometry, never pixels in a screenshot.

export const near = (a: number, b: number, by = 2) => Math.abs(a - b) <= by;

// The width of `chs` characters in the type of the
// element matched by `selector`, measured on a probe
// stood inside it: a ch is the width of the type it is
// measured in, so every measure in this file is taken in
// the type it belongs to.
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

// A colour, as an rgb() string. Tailwind v4 states its
// palette in oklch, which the browser serializes as lab()
// in computed style; naming an expectation in lab() would
// pin the serialization, not the colour. Drawing the
// computed colour through a canvas reads it back in
// sRGB, the terms the expectations are stated in.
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
