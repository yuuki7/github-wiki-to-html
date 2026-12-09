"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { mathJaxConfig } from "../lib/mathjax-config";

// MathJax's typesetting for one article body: loaded on demand
// only on pages whose content contains mathematics, so math-free
// pages never download MathJax or its fonts.

const MATHJAX_STARTUP_SRC = "https://cdn.jsdelivr.net/npm/mathjax@4.1.3/startup.js";
const MATHJAX_INTEGRITY =
  "sha512-tH/4ZNVagHI1V1PoNANgtQ6M0IWM0PG/xdCHUet+PksU0LDnja3MeVDWv7Xv12IrKykfqVqr9YePBYvzE4kBRA==";

interface MathJaxGlobal {
  startup?: { promise?: Promise<unknown> };
  typesetPromise?: (elements: HTMLElement[]) => Promise<unknown>;
}

let mathJaxLoadPromise: Promise<MathJaxGlobal | null> | null = null;

const loadScript = (src: string, integrity?: string): Promise<void> =>
  new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    if (integrity) {
      script.integrity = integrity;
      script.crossOrigin = "anonymous";
    }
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
      await loadScript(MATHJAX_STARTUP_SRC, MATHJAX_INTEGRITY);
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
      } catch {
        // The article stands as written.
      }
    })();
    return () => {
      cancelled = true;
    };
    // ArticleKey is a deliberate re-run trigger, not a value
    // the body reads: a new article re-typesets even when
    // hasMath is unchanged.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [hasMath, articleKey]);
  return <div ref={ref}>{children}</div>;
}
