import type { Page } from "@playwright/test";

// The stylesheet's contracts, in a real browser. The CSS
// states the site's measures in its comments — the 66ch
// column, the half-measure sidebar, the breakpoint where
// the columns stack, the layers' order — and this file
// pins those statements to the rendered page, so a change
// to the stylesheet that breaks one fails here rather
// than reaching a reader. What is measured is computed
// style and geometry, never pixels in a screenshot: the
// numbers survive a different Palatino substitute, while
// a picture would not.

export const near = (a: number, b: number, by = 2) => Math.abs(a - b) <= by;

// The width of `chs` characters in the type of the
// element matched by `selector`, measured on a probe
// stood inside it: a ch is the width of the type it is
// measured in, so every measure in this file is taken in
// the type it belongs to.
export const measureCh = async (
  page: Page,
  selector: string,
  chs: number,
): Promise<number> =>
  page.evaluate(
    ({ selector, chs }) => {
      const host = document.querySelector(selector);
      if (host === null) throw new Error(`no element matches ${selector}`);
      const probe = document.createElement("div");
      probe.style.width = `${chs}ch`;
      probe.style.visibility = "hidden";
      host.appendChild(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    },
    { selector, chs },
  );

type StyleProperty =
  | "animationName"
  | "backgroundColor"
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

export const computed = async (
  page: Page,
  selector: string,
  property: StyleProperty,
): Promise<string> => {
  const cssProperty = property.replace(
    /[A-Z]/g,
    (letter) => `-${letter.toLowerCase()}`,
  );
  return page.evaluate(
    ({ selector, cssProperty }) => {
      const element = document.querySelector(selector);
      if (element === null) throw new Error(`no element matches ${selector}`);
      return getComputedStyle(element).getPropertyValue(cssProperty);
    },
    { selector, cssProperty },
  );
};
