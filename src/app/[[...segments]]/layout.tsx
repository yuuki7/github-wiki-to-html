import type { ReactNode } from "react";
import type { Metadata } from "next";
import "../globals.css";
import RouteShell from "../../components/frame/RouteShell";
import LanguageDocument from "../../components/language/LanguageDocument";
import { metadataForView } from "../../page-data/route-metadata";
import { routeView } from "../../page-data/route-view";

// The one root layout, over every path. The route view resolves what a path
// serves once -- the document's language, the head, the frame -- so they cannot
// disagree, and the frame stays in place across pages and languages.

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
