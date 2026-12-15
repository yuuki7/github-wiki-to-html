"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { mathJaxConfig } from "../mathjax-config";

// MathJax typesetting for one article body, loaded only when the content
// contains mathematics. Served from the site itself: the build copies
// MathJax and its fonts into the assets.
const MATHJAX_STARTUP_SRC = "/assets/mathjax/startup.js";

interface MathJaxGlobal {
  startup?: { promise?: Promise<unknown> };
  typesetPromise?: (elements: HTMLElement[]) => Promise<unknown>;
}

let mathJaxLoadPromise: Promise<MathJaxGlobal | null> | null = null;

const loadScript = (src: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    // Not async=false: a dynamically inserted script with async=false holds
    // back the load event, so a page with math would wait on MathJax itself
    // (forever, if the request hangs). Typesetting is an enhancement only.
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });

const ensureMathJax = (): Promise<MathJaxGlobal | null> => {
  const existing = (window as unknown as { MathJax?: MathJaxGlobal }).MathJax;
  if (existing?.typesetPromise) {
    return Promise.resolve(existing);
  }
  if (mathJaxLoadPromise) {
    return mathJaxLoadPromise;
  }

  mathJaxLoadPromise = (async () => {
    try {
      (window as unknown as { MathJax?: unknown }).MathJax = mathJaxConfig;
      await loadScript(MATHJAX_STARTUP_SRC);
      return (window as unknown as { MathJax?: MathJaxGlobal }).MathJax ?? null;
    } catch {
      mathJaxLoadPromise = null;
      return null;
    }
  })();
  return mathJaxLoadPromise;
};

export default function Typeset({
  hasMath,
  articleKey,
  children,
}: {
  hasMath: boolean;
  articleKey: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // articleKey is a deliberate re-run trigger: a new article re-typesets
  // even when hasMath is unchanged.
  useEffect(() => {
    if (!hasMath) {
      return;
    }
    const element = ref.current;
    if (!element) {
      return;
    }
    let cancelled = false;
    void (async () => {
      // A typesetting failure leaves the article as written.
      try {
        const mathJax = await ensureMathJax();
        if (cancelled || !mathJax) {
          return;
        }
        if (mathJax.startup?.promise) {
          await mathJax.startup.promise;
          if (cancelled) {
            return;
          }
        }
        await mathJax.typesetPromise?.([element]);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [hasMath, articleKey]);
  return <div ref={ref}>{children}</div>;
}
