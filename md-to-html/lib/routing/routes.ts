import { assertComplete, getEntries } from "../pipeline/content.ts";
import { pageHref } from "./urls.ts";
import { siteConfig } from "../site-config.ts";
import type { ArticleEntry, PageEntry, SiteConfig } from "../types.ts";

// The site's route table: every URL the site serves, and what
// is served there — a home page, an article page, or a stub
// that redirects to a page. The table is the one place the
// URL scheme lives; the app directory only asks it which
// paths a language's pages are and what a path serves.
//
// The table is built by a pure function of the entries and
// the site's configuration. The app supplies the real
// entries and the real configuration through routeTable();
// tests supply fixtures of their own, so no test depends on
// the generated content or on a build having happened.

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

// The homes: the default language's at the root, every other
// language's under its code. Every language the site declares
// gets a home page, whether or not it has any page yet; the
// list comes from the configuration, never from the content.
//
// Homes are set after the articles and overwrite them on
// purpose: a home owns its one-segment path even when an article's
// slug equals a language code. The default language's home
// addressed with its code redirects to the root.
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

// The redirects, last: a redirect claims only the paths no
// page or home already serves, because the existing page
// always wins over a redirect. A redirect carries the
// language its target's body had under the old name, and the
// root form of the old URL serves that language's version of
// the target — the old URL named that language's page. That
// version exists when the old name's language is the
// target's own or one the site declares; otherwise the root
// form serves the target's original, the successor of the
// old page itself. The old name's forms in the other declared
// languages serve those languages' versions.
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
    const rootLang =
      own === original.data.language || config.supportedLanguages.includes(own)
        ? own
        : original.data.language;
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

// The real site's route table, built once from the generated
// content. Building it refuses incomplete translations, so
// the site build fails while any page lacks a version in
// some language; missingVersions states the rule.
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

// Every path the site serves, as segment lists: the
// generateStaticParams of the app directory's one page.
// The default language's paths at the root, each other
// language's paths under its prefix, and the root-level
// originals in other languages.
export const servedPaths = (table: ReadonlyMap<string, Route>, config: SiteConfig): string[][] => {
  const seen = new Set<string>();
  const paths: string[][] = [];
  const add = (segments: string[]): void => {
    const key = pathKey(segments);
    if (!seen.has(key)) {
      seen.add(key);
      paths.push(segments);
    }
  };
  for (const segments of pathsForLanguage(table, config.defaultLanguage)) {
    add(segments);
  }
  for (const language of config.supportedLanguages) {
    if (language === config.defaultLanguage) {
      continue;
    }
    for (const segments of pathsForLanguage(table, language)) {
      if (segments[0] === language) {
        add(segments);
      }
    }
  }
  for (const [path, route] of table) {
    if (
      route.type === "article" &&
      route.lang !== config.defaultLanguage &&
      path !== "" &&
      !path.includes("/")
    ) {
      add([path]);
    }
  }
  return paths;
};

// What one path serves, if anything: the one lookup into the
// route table. The table is keyed by raw segments, while Next.js
// hands route params to pages and layouts still percent-encoded,
// so decode each segment here — exactly once, at this boundary.
// Callers pass the params as they received them.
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
