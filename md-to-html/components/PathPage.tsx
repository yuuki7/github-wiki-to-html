import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articlePageDataFull } from "../lib/page-data";
import { buildMetadata } from "../lib/metadata";
import { pathsForLanguage, routeFor } from "../lib/routes";
import ArticleView from "./ArticleView";
import HomeView from "./HomeView";
import RedirectStub from "./RedirectStub";

// The one page component behind every route: it asks the
// route table (lib/routes.ts) what a path serves and renders
// that. Each language's app directory re-exports this with
// its own static paths, so that the document's language —
// set by that directory's layout — is the page's language.

export { pathsForLanguage };

export default async function PathPage({ segments }: { segments: string[] }) {
  // The segments are the route params as Next.js delivered
  // them, still percent-encoded; routeFor decodes them.
  const route = routeFor(segments);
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

// The head of an original page served at the root (see
// routeMetadata for the framed routes).
export async function originalMetadata(
  params: Promise<{ slug: string }>,
): Promise<Metadata> {
  const { slug } = await params;
  const route = routeFor([slug]);
  if (!route || route.type !== "article") return {};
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
