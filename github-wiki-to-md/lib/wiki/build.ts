import fs from "node:fs";
import path from "node:path";

/**
 * The build's orchestration: pages, translations, routes, and every output
 * kind, from one resolved view of the wiki.
 * @packageDocumentation
 */

import type { History } from "../git/index.ts";
import type { LanguageDetector } from "../language.ts";
import type { MetaRow } from "../meta/index.ts";
import type { MetaAccess } from "../meta/access.ts";
import { redirectRows } from "./redirects.ts";
import { pageFrontMatter, renderPage } from "./front-matter.ts";
import type { OutputHost } from "./output-host.ts";
import { renderRedirectOutputs } from "./outputs.ts";
import type { OutputContent } from "./write.ts";
import {
  type OriginalPage,
  collectPages,
  isImageAsset,
  collectOriginalRecords,
  getRootEntries,
} from "./pages.ts";
import {
  collectActiveLanguages,
  buildRoutesByLanguage,
  verifyNoLanguageCollisions,
  buildVersionMap,
} from "./routes.ts";
import type { LinkRoutes } from "../markdown/index.ts";
import { SPECIAL_PAGE_NAMES } from "./special.ts";

/** What the build reads from the wiki, and the settings it runs with. */
export interface BuildHost extends OutputHost {
  readonly history: History;
  readonly metaPath: string | null;
  readonly ignoreMeta: boolean;
  readonly prevHead: string | null;

  /** META.md: rows, sync, write. */
  readonly metadata: MetaAccess;

  /** The META.md row for a slug, when META.md is in use. */
  getMetadata(slug: string): MetaRow | undefined;

  /** Whether the wiki has the page committed. */
  isCommitted(name: string): boolean;

  /** Pages never emitted as articles. */
  readonly ungeneratedPages: ReadonlySet<string>;

  /** The language detector, when the caller supplied one. */
  readonly detectLanguage: LanguageDetector | null;

  /** The fallback language, when the caller supplied one. */
  readonly defaultLanguage: string | null;

  /** The META rows, as last read or synced. */
  getMeta(): ReadonlyMap<string, MetaRow>;
}

/**
 * One output per article: front matter, then the rendered body.
 */
const addArticleOutputs = (
  outputs: Map<string, OutputContent>,
  host: BuildHost,
  originals: ReadonlyMap<string, OriginalPage>,
  meta: ReadonlyMap<string, MetaRow>,
  routes: ReadonlyMap<string, LinkRoutes>,
): void => {
  for (const [slug, original] of originals) {
    // The language is the original's, when one is known: unknown pages sit
    // at the root, and their front matter carries no language.
    const language = original.language;
    const frontMatter = pageFrontMatter(host, original.page, slug, language);
    const body = renderPage(host, original.page, routes.get(language ?? ""));
    outputs.set(`${language ? `${language}/` : ""}${slug}.md`, `${frontMatter}---\n\n${body}`);
  }
};

/**
 * The special pages, in the site's language when it has one.
 */
const addSpecialOutputs = (
  outputs: Map<string, OutputContent>,
  host: BuildHost,
  routes: ReadonlyMap<string, LinkRoutes>,
): void => {
  for (const name of SPECIAL_PAGE_NAMES) {
    const fileName = `${name}.md`;
    if (!host.history.hasFile(fileName)) {
      continue;
    }
    const language = host.siteLanguage;
    const key = language ? `${language}/${fileName}` : fileName;
    outputs.set(
      key,
      `${pageFrontMatter(host, fileName, name, language ?? "")}---\n\n${renderPage(host, fileName, language ? routes.get(language) : undefined)}`,
    );
  }
};

/**
 * Image assets are language-neutral, but pages reference them by relative name,
 * so every emitted language directory gets its own copy.
 */
const addImageAssetOutputs = (
  outputs: Map<string, OutputContent>,
  host: BuildHost,
  languages: readonly string[],
): void => {
  for (const entry of getRootEntries(host.history)) {
    if (!isImageAsset(entry.name())) {
      continue;
    }
    const content = new Uint8Array(fs.readFileSync(path.join(host.history.repoPath, entry.name())));
    for (const language of languages) {
      outputs.set(`${language}/${entry.name()}`, content);
    }
  }
};

/** What one build resolves before it renders anything: pages, metadata, languages and link routes. */
export interface ResolvedWiki {
  /** The rows of META.md, synced from the history. */
  meta: Map<string, MetaRow>;

  /** The original pages, by slug. */
  originals: Map<string, OriginalPage>;

  /** The languages with output. */
  languages: string[];

  /** The link routes of each language. */
  routes: Map<string, LinkRoutes>;

  /** The root file names: what the wiki holds. */
  rootNames: Set<string>;

  /** The redirect rows: META.md's, or (with no META.md) read from the rename history. */
  redirects: Map<string, MetaRow>;
}

/**
 * Resolves the wiki once: pages, META.md, languages and routes.
 * @param host - The wiki and its settings.
 * @returns Everything the outputs and the page readers need.
 */
export const resolveWiki = (host: BuildHost): ResolvedWiki => {
  // The generated pages, and (when one is configured) META.md synced from
  // the history; the caller writes it back, not here.
  const pages = collectPages(host.history, host.ungeneratedPages);
  const meta = host.metadata.sync();

  // One language matrix over the originals, so each link can carry the
  // prefix of the language it is read in.
  const originals = collectOriginalRecords(host.history, pages, meta, host.supportedLanguages, {
    detect: host.detectLanguage,
    default: host.defaultLanguage,
  });
  const versions = buildVersionMap(originals);
  const languages = collectActiveLanguages(versions, host.siteLanguage);
  verifyNoLanguageCollisions(originals, meta, languages);
  const redirects = redirectRows(host.metadata, pages, meta, originals);
  const routes = buildRoutesByLanguage(languages, versions, redirects, host.supportedLanguages);
  const rootNames = new Set(getRootEntries(host.history).map((entry) => entry.name()));
  return { meta, originals, languages, routes, rootNames, redirects };
};

/**
 * Every output of a prepared wiki.
 * @param host - The wiki and its settings.
 * @param prepared - The resolved pages and routes.
 * @returns Output path to content.
 */
export const renderMarkdown = (
  host: BuildHost,
  prepared: ResolvedWiki,
): Map<string, OutputContent> => {
  const outputs = new Map<string, OutputContent>();

  // Every output kind, into one map.
  addArticleOutputs(outputs, host, prepared.originals, prepared.meta, prepared.routes);
  addSpecialOutputs(outputs, host, prepared.routes);
  for (const [relative, content] of renderRedirectOutputs(host, prepared.redirects)) {
    outputs.set(relative, content);
  }
  addImageAssetOutputs(outputs, host, prepared.languages);

  return outputs;
};
