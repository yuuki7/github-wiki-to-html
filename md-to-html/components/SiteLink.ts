"use client";

import { createElement, type ReactNode } from "react";
import Link from "next/link";

// An internal link, navigated by the framework's router, so
// the frame the layouts render stays standing while the page
// changes. External and in-page links stay plain anchors.
// Written without JSX, in a .ts file, because the Markdown
// pipeline that maps anchors to this component is imported
// by the unit tests, which Node runs without a JSX loader.

export default function SiteLink({
  href,
  children,
  ...rest
}: {
  href?: string;
  children?: ReactNode;
  [key: string]: unknown;
}) {
  if (href && href.startsWith("/") && !href.startsWith("//")) {
    return createElement(Link, { href, ...rest }, children);
  }
  return createElement("a", { href, ...rest }, children);
}
