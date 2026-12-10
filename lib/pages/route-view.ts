import { defaultLanguage } from "../site-config.ts";
import { routeForSegments } from "../routing/routes.ts";
import type { ArticleEntry, PageEntry } from "../pipeline/content.ts";
import { assertNever } from "../assert.ts";
import { type ArticlePageDataFull, articlePageDataFull } from "./article-page-data.ts";
import { type HomePageData, homePageData } from "./home-page-data.ts";

// What one path serves, resolved once and read by every layer
// that needs it: the document's language, the head's metadata,
// the shell's frame, and the page's body. Before this, each
// layer resolved the same path itself, so four switches over
// the route kinds had to agree. Now there is one switch, and
// the layers only choose what to render from its result.

// The article page's data once it is known not to be a redirect.
export type ArticlePageData = Extract<ArticlePageDataFull, { isRedirect: false }>;

export type RouteView =
  // A page the route table does not serve.
  | { kind: "notFound"; language: string }
  // A redirect stub: a meta-refresh document that sends the
  // reader to targetHref at once.
  | { kind: "stub"; language: string; title: string; targetHref: string }
  // An article route backed by a redirect entry (an old name).
  | { kind: "redirect"; language: string; entry: PageEntry; targetHref: string }
  | { kind: "home"; language: string; data: HomePageData }
  | { kind: "article"; language: string; entry: ArticleEntry; data: ArticlePageData };

// The view of one path. The route table gives the route, and the
// cached page-data builders give each kind its data; calling this
// from several layers costs one table lookup each, not one render.
export const routeView = async (segments: string[]): Promise<RouteView> => {
  const route = routeForSegments(segments);
  if (!route) {
    return { kind: "notFound", language: defaultLanguage };
  }
  switch (route.type) {
    case "home":
      return { kind: "home", language: route.lang, data: await homePageData(route.lang) };
    case "stub":
      return {
        kind: "stub",
        language: route.lang,
        title: route.title,
        targetHref: route.redirectTo,
      };
    case "article": {
      const data = await articlePageDataFull(route.entry, route.lang);
      if (data.isRedirect) {
        return {
          kind: "redirect",
          language: route.lang,
          entry: route.entry,
          targetHref: data.targetHref,
        };
      }
      // The data is a redirect's only for a non-article entry, which
      // the route table never puts behind an article route.
      const entry = route.entry;
      if (entry.data.kind !== "article") {
        throw new Error(`${entry.id}: not an article or a redirect`);
      }
      // The spread narrows the entry to its article member: the data
      // is the same object, now known to be an article's.
      return {
        kind: "article",
        language: entry.data.language,
        entry: { ...entry, data: entry.data },
        data,
      };
    }
    default:
      return assertNever(route);
  }
};
