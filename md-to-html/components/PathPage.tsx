import type { Metadata } from "next";
import { notFound } from "next/navigation";
import site from "../../data/site.json";
import { defaultLanguage, supportedLanguages } from "../lib/i18n";
import { articlePageDataFull, homePageData } from "../lib/page-data";
import { buildMetadata } from "../lib/metadata";
import { pathsForLanguage, routeFor, routeTable } from "../lib/routes";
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

// Every path the site serves, as the static params of the
// app directory's one page: the default language's paths at
// the root, each other language's paths under its prefix,
// and the root-level originals in other languages.
export function allStaticParams(): { segments: string[] }[] {
  const seen = new Set<string>();
  const params: { segments: string[] }[] = [];
  const add = (segments: string[]): void => {
    const key = segments.join("/");
    if (seen.has(key)) return;
    seen.add(key);
    params.push({ segments });
  };
  for (const segments of pathsForLanguage(defaultLanguage)) add(segments);
  for (const language of supportedLanguages) {
    if (language === defaultLanguage) continue;
    for (const segments of pathsForLanguage(language)) {
      if (segments[0] === language) add(segments);
    }
  }
  for (const [path, route] of routeTable()) {
    if (
      route.type === "article" &&
      route.lang !== defaultLanguage &&
      path !== "" &&
      !path.includes("/")
    ) {
      add([path]);
    }
  }
  return params;
}

// The route's head, as the framework's Metadata, resolved
// from the same segments the shell frames (see RouteShell).
export async function pageMetadata(segments: string[]): Promise<Metadata> {
  const route = routeFor(segments);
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
