// The route table: every URL served and what stands there. buildRouteTable
// is pure over entries and configuration; routeTable builds the real one
// once.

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
  entry.data.type === "article" && !entry.data.translation;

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

type RouteTable = Map<string, Route>;

// Claim a path, failing with both sources on collision. Redirects claim
// only unserved paths.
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

const addArticleRoutes = (
  table: RouteTable,
  entries: PageEntry[],
  config: SiteConfig,
  add: ReturnType<typeof claimant>,
): void => {
  for (const entry of entries) {
    if (entry.data.type === "article" && entry.data.label !== "unpublished") {
      if (entry.data.translation) {
        add(
          [entry.data.language, entry.data.slug],
          { type: "article", entry, lang: entry.data.language },
          entry.filePath,
        );
      } else if (config.supportedLanguages.includes(entry.data.slug)) {
        // The slug names a language, so the root URL is that language's
        // home. Editors write what they write; the original is served
        // under its own language's prefix instead.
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

// Homes for every declared language; the default code stubs to root.
const addHomeRoutes = (
  table: RouteTable,
  config: SiteConfig,
  add: ReturnType<typeof claimant>,
): void => {
  table.set(pathKey([]), { type: "home", lang: config.defaultLanguage });
  for (const lang of config.supportedLanguages) {
    if (lang !== config.defaultLanguage) {
      add([lang], { type: "home", lang }, `${lang} home`);
    }
  }
  add(
    [config.defaultLanguage],
    {
      type: "stub",
      title: config.name,
      lang: config.defaultLanguage,
      redirectTo: "/",
    },
    `${config.defaultLanguage} home redirect`,
  );
};

// Root language for an old name: its recorded language when supported or
// the target's own, else the target's original.
export const redirectRootLanguage = (
  oldNameLanguage: string,
  targetOriginalLanguage: string,
  supportedLanguages: readonly string[],
): string =>
  oldNameLanguage === targetOriginalLanguage || supportedLanguages.includes(oldNameLanguage)
    ? oldNameLanguage
    : targetOriginalLanguage;

// Redirects last, claiming only unserved paths; a missing target original
// fails the build.
const addRedirectRoutes = (
  table: RouteTable,
  entries: PageEntry[],
  config: SiteConfig,
  originalsBySlug: ReadonlyMap<string, ArticleEntry>,
  add: ReturnType<typeof claimant>,
): void => {
  for (const entry of entries) {
    if (entry.data.type !== "redirect") {
      continue;
    }
    const { slug, language: own } = entry.data;
    const original = originalsBySlug.get(entry.data.target_slug);
    if (!original) {
      throw new Error(
        `${entry.filePath}: redirect target ${entry.data.target_slug} has no original article`,
      );
    }

    // Unpublished is unserved, the old name and its target alike: a
    // redirect to a page with no route would publish a dead end.
    if (entry.data.label === "unpublished" || original.data.label === "unpublished") {
      continue;
    }
    const rootLang = redirectRootLanguage(own, original.data.language, config.supportedLanguages);
    if (!table.has(pathKey([slug]))) {
      add([slug], { type: "article", entry, lang: rootLang }, entry.filePath);
    }
    if (!table.has(pathKey([rootLang, slug]))) {
      // The old name under its root language redirects to the code-less form.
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

  addArticleRoutes(table, entries, config, add);
  addHomeRoutes(table, config, add);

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

// The real site's table, built once from generated content and cached for
// the process.
export const routeTable = (): ReadonlyMap<string, Route> => {
  if (tableCache) {
    return tableCache;
  }
  const entries = getEntries();
  assertComplete(entries, siteConfig);
  tableCache = buildRouteTable(entries, siteConfig);
  return tableCache;
};

// Paths served in one language, as segment lists.
export const getLanguagePaths = (table: ReadonlyMap<string, Route>, lang: string): string[][] =>
  [...table.entries()]
    .filter(([, route]) => route.lang === lang)
    .map(([path]) => (path === "" ? [] : path.split("/")));

// Every served path for generateStaticParams, grouped by declared
// language; routes in undeclared languages are omitted.
export const servedPaths = (table: ReadonlyMap<string, Route>, config: SiteConfig): string[][] =>
  config.supportedLanguages.flatMap((lang) => getLanguagePaths(table, lang));

// What a path serves, if anything: the one lookup. Segments arrive
// percent-encoded from Next.js, so decode each here -- exactly once, at this
// boundary -- and callers pass params as received.
export const findRoute = (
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

export const routeForSegments = (encodedSegments: string[]): Route | undefined =>
  findRoute(routeTable(), encodedSegments);
