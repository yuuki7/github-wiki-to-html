"use client";

import { type ReactNode, createElement } from "react";
import Link from "next/link";

// An internal link, navigated by the framework's router so the frame stays
// standing while the page changes; external and in-page links stay plain
// anchors. No JSX: the Markdown pipeline mapping anchors to it runs in Node tests.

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
