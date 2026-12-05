import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "../lib/site-config";
import { articlePageDataFull, homePageData } from "../lib/page-data";
import { buildMetadata } from "../lib/metadata";
import { routeFor, routeTable } from "../lib/routes";
import ArticleView from "./ArticleView";
import HomeView from "./HomeView";
import RedirectStub from "./RedirectStub";

// The one page component behind every route: it asks the
// route table (lib/routes.ts) what a path serves and renders
// that. The app directory is a single optional catch-all over
// this component, so the table alone decides which paths
// exist and what language each is served in.

export default async function PathPage({ segments }: { segments: string[] }) {
  // The segments are the route params as Next.js delivered
  // them, still percent-encoded; routeFor decodes them.
  const route = routeFor(routeTable(), segments);
  if (!route) notFound();
  switch (route.type) {
    case "home":
      return <HomeView lang={route.lang} />;
    case "article":
      return <ArticleView entry={route.entry} lang={route.lang} />;
    case "stub":
      return (
        <RedirectStub
          title={route.title}
          language={route.lang}
          targetHref={route.redirectTo}
        />
      );
  }
}

// The route's head, as the framework's Metadata, resolved
// from the same segments the shell frames (see RouteShell).
export async function pageMetadata(segments: string[]): Promise<Metadata> {
  const route = routeFor(routeTable(), segments);
  if (!route || route.type === "stub") return {};
  if (route.type === "home") {
    const data = await homePageData(route.lang);
    return buildMetadata({
      title: site.name,
      alternates: data.languageLinks,
      canonical: data.canonical,
      ogType: "website",
      xDefaultHref: data.xDefaultHref,
    });
  }
  if (route.entry.data.kind !== "article") return {};
  const data = await articlePageDataFull(route.entry, route.lang);
  if (data.isRedirect) return {};
  return buildMetadata({
    title: route.entry.data.title,
    alternates: data.articleLinks,
    canonical: data.canonical,
    ogType: "article",
    meta: data.meta,
    xDefaultHref: data.xDefaultHref ?? undefined,
  });
}
