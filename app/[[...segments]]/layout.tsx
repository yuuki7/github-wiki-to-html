import type { ReactNode } from "react";
import type { Metadata } from "next";
import "../globals.css";
import RouteShell from "../../components/frame/RouteShell";
import LanguageDocument from "../../components/language/LanguageDocument";
import { metadataForView } from "../../lib/pages/route-metadata";
import { routeView } from "../../lib/pages/route-view";

// The one root layout, over every path the site serves. The
// route view (lib/pages/route-view.ts) resolves what a path
// serves once: the document's language, the head, and the
// frame all read it from there, so they cannot disagree. The
// head and shell are rendered here too, so the frame stays
// in place while the reader moves between pages, across
// languages as well.

export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ segments?: string[] }>;
}) {
  const { segments = [] } = await params;
  const view = await routeView(segments);
  return (
    <LanguageDocument language={view.language}>
      <RouteShell view={view}>{children}</RouteShell>
    </LanguageDocument>
  );
}

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}): Promise<Metadata> => {
  const { segments = [] } = await params;
  return metadataForView(await routeView(segments));
};
