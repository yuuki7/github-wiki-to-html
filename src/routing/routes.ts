// The site's route table: every URL served, and what stands there -- a home,
// an article, or a redirect stub. The one place the URL scheme lives; the app
// only asks it which paths a language has and what a path serves.
//
// A pure function of entries and configuration: the app supplies the real
// ones, tests their own fixtures, so no test needs generated content.

import { assertComplete, getEntries } from "../pipeline/content.ts";
import { pageHref } from "./urls.ts";
import { siteConfig } from "../site-config.ts";
import type { ArticleEntry, PageEntry } from "../pipeline/content.ts";
import type { SiteConfig } from "../site-config.ts";
export type Route =
  | { type: "home"; lang: string }
  | { type: "article"; entry: PageEntry; lang: string }
  | { type: "stub"; title: string; lang: string; redirectTo: string };

export { siteConfig } from "../site-config.ts";

const isOriginalArticle = (entry: PageEntry): entry is ArticleEntry =>
  entry.data.kind === "article" && !entry.data.translation;

const pathKey = (segments: string[]): string => segments.join("/");

const describeRoute = (route: Route): string => {
  if (route.type === "home") {
    return `${route.lang} home`;
  }
  if (route.type === "article") {
    return route.entry.filePath;
  }
  return `${route.title} redirect`;
};

// The map under construction, with the one way to add a path:
// a path claimed twice by the same layer is a content bug, and
// is reported with both sources instead of one silently winning.
type RouteTable = Map<string, Route>;

const claimant =
  (table: RouteTable) =>
  (segments: string[], route: Route, source: string): void => {
    const path = pathKey(segments);
    const previous = table.get(path);
    if (previous) {
      throw new Error(
        `route collision at /${path}: ${describeRoute(previous)} conflicts with ${source}`,
      );
    }
    table.set(path, route);
  };

// The articles: an original at the root and its own language's
// code as a stub to it, a translation under its language.
const addArticleRoutes = (
  table: RouteTable,
  entries: PageEntry[],
  add: ReturnType<typeof claimant>,
): void => {
  for (const entry of entries) {
    if (entry.data.kind === "article") {
      if (entry.data.translation) {
        // A translation lives under its language.
        add(
          [entry.data.language, entry.data.slug],
          { type: "article", entry, lang: entry.data.language },
          entry.filePath,
        );
      } else {
        // An original lives at the root. The same article addressed
        // with its original language's code redirects to the
        // code-less URL.
        add(
          [entry.data.slug],
          { type: "article", entry, lang: entry.data.language },
          entry.filePath,
        );
        add(
          [entry.data.language, entry.data.slug],
          {
            type: "stub",
            title: entry.data.title,
            lang: entry.data.language,
            redirectTo: pageHref(entry.data.language, entry.data.slug),
          },
          `${entry.filePath} language redirect`,
        );
      }
    }
  }
};

// The homes: the default language's at the root, others under their code,
// every declared language getting one. Set after the articles and on
// purpose over a same-named article; the default's code redirects to root.
const addHomeRoutes = (table: RouteTable, config: SiteConfig): void => {
  table.set(pathKey([]), { type: "home", lang: config.defaultLanguage });
  for (const lang of config.supportedLanguages) {
    if (lang !== config.defaultLanguage) {
      table.set(pathKey([lang]), { type: "home", lang });
    }
  }
  table.set(pathKey([config.defaultLanguage]), {
    type: "stub",
    title: config.name,
    lang: config.defaultLanguage,
    redirectTo: "/",
  });
};

// Language the root form of an old name serves: the language the page's body
// had there if known, else the target's original. META.md records the same
// fact, so both sides state one rule.
export const redirectRootLanguage = (
  oldNameLanguage: string,
  targetOriginalLanguage: string,
  supportedLanguages: readonly string[],
): string =>
  oldNameLanguage === targetOriginalLanguage || supportedLanguages.includes(oldNameLanguage)
    ? oldNameLanguage
    : targetOriginalLanguage;

// The redirects, last: they claim only paths nothing else serves, since an
// existing page wins. The root form serves the version the old name's
// language had; other declared languages serve their own versions.
const addRedirectRoutes = (
  table: RouteTable,
  entries: PageEntry[],
  config: SiteConfig,
  originalsBySlug: ReadonlyMap<string, ArticleEntry>,
  add: ReturnType<typeof claimant>,
): void => {
  for (const entry of entries) {
    if (entry.data.kind !== "redirect") {
      continue;
    }
    const { slug, language: own } = entry.data;
    const original = originalsBySlug.get(entry.data.target_slug);
    if (!original) {
      throw new Error(
        `${entry.filePath}: redirect target ${entry.data.target_slug} has no original article`,
      );
    }
    const rootLang = redirectRootLanguage(own, original.data.language, config.supportedLanguages);
    if (!table.has(pathKey([slug]))) {
      add([slug], { type: "article", entry, lang: rootLang }, entry.filePath);
    }
    if (!table.has(pathKey([rootLang, slug]))) {
      // The old name addressed with its own language's code
      // redirects to the code-less form.
      add(
        [rootLang, slug],
        {
          type: "stub",
          title: entry.data.title,
          lang: rootLang,
          redirectTo: pageHref(rootLang, slug),
        },
        `${entry.filePath} language redirect`,
      );
    }
    for (const lang of config.supportedLanguages) {
      if (lang !== rootLang && !table.has(pathKey([lang, slug]))) {
        add([lang, slug], { type: "article", entry, lang }, entry.filePath);
      }
    }
  }
};

export const buildRouteTable = (
  entries: PageEntry[],
  config: SiteConfig,
): ReadonlyMap<string, Route> => {
  const table: RouteTable = new Map();
  const add = claimant(table);

  addArticleRoutes(table, entries, add);
  addHomeRoutes(table, config);

  const originalsBySlug = new Map<string, ArticleEntry>();
  for (const entry of entries) {
    if (isOriginalArticle(entry)) {
      originalsBySlug.set(entry.data.slug, entry);
    }
  }
  addRedirectRoutes(table, entries, config, originalsBySlug, add);

  return table;
};

let tableCache: ReadonlyMap<string, Route> | null = null;

// The real site's table, built once from generated content. Building it
// refuses incomplete translations, so the build fails while any page lacks
// a version in some language.
export const routeTable = (): ReadonlyMap<string, Route> => {
  if (tableCache) {
    return tableCache;
  }
  const entries = getEntries();
  assertComplete(entries, siteConfig);
  tableCache = buildRouteTable(entries, siteConfig);
  return tableCache;
};

// The paths served in one language, as segment lists: the
// generateStaticParams of that language's pages.
export const pathsForLanguage = (table: ReadonlyMap<string, Route>, lang: string): string[][] =>
  [...table.entries()]
    .filter(([, route]) => route.lang === lang)
    .map(([path]) => (path === "" ? [] : path.split("/")));

// Every path served, as segment lists: generateStaticParams of the one page.
// Each route belongs to one language, and pathsForLanguage partitions the
// table by language, so the languages' lists together are the table.
export const servedPaths = (table: ReadonlyMap<string, Route>, config: SiteConfig): string[][] =>
  config.supportedLanguages.flatMap((lang) => pathsForLanguage(table, lang));

// What a path serves, if anything: the one lookup. Segments arrive
// percent-encoded from Next.js, so decode each here -- exactly once, at this
// boundary -- and callers pass params as received.
export const routeFor = (
  table: ReadonlyMap<string, Route>,
  encodedSegments: string[],
): Route | undefined => {
  try {
    const segments = encodedSegments.map((segment) => decodeURIComponent(segment));
    return table.get(pathKey(segments));
  } catch {
    // A segment that is not a valid percent-encoding (`/a%`) names
    // no page: it is the not-found answer, not a crash.
    return undefined;
  }
};

// The route for a path's segments against the site's own table.
export const routeForSegments = (encodedSegments: string[]): Route | undefined =>
  routeFor(routeTable(), encodedSegments);
