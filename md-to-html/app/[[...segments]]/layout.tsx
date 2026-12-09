import type { ReactNode } from "react";
import type { Metadata } from "next";
import "../globals.css";
import RouteShell from "../../components/frame/RouteShell";
import LanguageDocument from "../../components/language/LanguageDocument";
import { pageMetadata } from "../../components/PathPage";
import { defaultLanguage } from "../../lib/site-config";
import { routeForSegments } from "../../lib/routing/routes";

// The one root layout, over every path the site serves. The
// route table says what language a path is served in — a
// prefixed path is in its prefix's language, a root-level
// original is in its own — so the document reads it from
// there. The route's head and shell are rendered here too,
// so the frame stays in place while the reader moves
// between pages, across languages as well.

export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ segments?: string[] }>;
}) {
  const { segments = [] } = await params;
  const lang = routeForSegments(segments)?.lang ?? defaultLanguage;
  return (
    <LanguageDocument language={lang}>
      <RouteShell segments={segments}>{children}</RouteShell>
    </LanguageDocument>
  );
}

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}): Promise<Metadata> => {
  const { segments = [] } = await params;
  return pageMetadata(segments);
};
