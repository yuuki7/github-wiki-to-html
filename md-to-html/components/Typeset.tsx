"use client";

import { useEffect, useRef, type ReactNode } from "react";

// MathJax's typesetting for one article body: loaded on demand
// only on pages whose content contains mathematics, so math-free
// pages never download MathJax or its fonts.

const MATHJAX_CONFIG_SRC = "/assets/js/mathjax-config.js";
const MATHJAX_STARTUP_SRC =
  "https://cdn.jsdelivr.net/npm/mathjax@4.1.2/startup.js";
const MATHJAX_INTEGRITY =
  "sha512-hWGDmsdTVDhEQ++tRfdduyZoXByJaAEMAGK3i/5dphjQrNplBhzLYHQIwR3ZqXH74uE1y5DNFpGNXQqWYhiUOQ==";

type MathJaxGlobal = {
  startup?: { promise?: Promise<unknown> };
  typesetPromise?: (elements: HTMLElement[]) => Promise<unknown>;
};

let mathJaxLoadPromise: Promise<MathJaxGlobal | null> | null = null;

function loadScript(src: string, integrity?: string): Promise<void> {
  return new Promise((resolve, reject) => {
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
}

function ensureMathJax(): Promise<MathJaxGlobal | null> {
  const existing = (window as unknown as { MathJax?: MathJaxGlobal }).MathJax;
  if (existing?.typesetPromise) return Promise.resolve(existing);
  if (mathJaxLoadPromise) return mathJaxLoadPromise;

  mathJaxLoadPromise = (async () => {
    try {
      await loadScript(MATHJAX_CONFIG_SRC);
      await loadScript(MATHJAX_STARTUP_SRC, MATHJAX_INTEGRITY);
      return (window as unknown as { MathJax?: MathJaxGlobal }).MathJax ?? null;
    } catch {
      mathJaxLoadPromise = null;
      return null;
    }
  })();
  return mathJaxLoadPromise;
}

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
    if (!hasMath) return;
    const element = ref.current;
    if (!element) return;
    let cancelled = false;
    void (async () => {
      try {
        const mathJax = await ensureMathJax();
        if (cancelled || !mathJax) return;
        if (mathJax.startup?.promise) {
          await mathJax.startup.promise;
          if (cancelled) return;
        }
        await mathJax.typesetPromise?.([element]);
      } catch {
        // The article stands as written.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasMath, articleKey]);
  return <div ref={ref}>{children}</div>;
}
