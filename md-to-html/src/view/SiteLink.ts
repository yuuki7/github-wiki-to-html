"use client";

import { type ReactNode, createElement } from "react";
import Link from "next/link";

// Root-relative links navigate via the router so the frame stays standing;
// external, protocol-relative, relative and in-page links stay plain
// anchors. No JSX, so Node can import it untransformed.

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
