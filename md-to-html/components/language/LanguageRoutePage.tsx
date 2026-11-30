import type { Metadata } from "next";
import site from "../../../data/site.json";
import { articlePageDataFull, homePageData } from "../../lib/page-data";
import { buildMetadata } from "../../lib/metadata";
import { routeFor } from "../../lib/routes";
import PathPage from "../PathPage";
import { pathsForLanguage } from "../../lib/routes";

export function languageStaticParams(language: string, prefixed: boolean) {
  return pathsForLanguage(language)
    .filter((segments) => !prefixed || segments[0] === language)
    .map((segments) => ({
      path: prefixed ? segments.slice(1) : segments,
    }));
}

export default async function LanguageRoutePage({
  language,
  prefixed,
  params,
}: {
  language: string;
  prefixed: boolean;
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return <PathPage segments={prefixed ? [language, ...path] : path} />;
}

// The route's head, as the framework's Metadata: the layouts
// export it as generateMetadata, resolved from the same
// segments the shell frames (see RouteShell).
export async function routeMetadata(
  language: string,
  prefixed: boolean,
  params: Promise<{ path?: string[] }>,
): Promise<Metadata> {
  const { path = [] } = await params;
  const route = routeFor(prefixed ? [language, ...path] : path);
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
