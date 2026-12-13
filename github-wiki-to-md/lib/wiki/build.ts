/**
 * The build's orchestration: pages, translations, routes, and every output
 * kind, from one resolved view of the wiki.
 * @packageDocumentation
 */

import type { History } from "../git/index.ts";
import type { MetaHost, MetaRow } from "../meta/index.ts";
import { pageFrontMatter, renderPage } from "./front-matter.ts";
import type { OutputHost } from "./output-host.ts";
import { redirectOutputs } from "./outputs.ts";
import type { OutputContent } from "./write.ts";
import {
  type OriginalPage,
  collectPages,
  isImageAsset,
  originalRecords,
  pageLanguage,
  getRootEntries,
} from "./pages.ts";
import {
  activeLanguages,
  routesByLanguage,
  verifyNoLanguageCollisions,
  versionMap,
} from "./routes.ts";
import type { LinkRoutes } from "../markdown/index.ts";

/** What the build reads from the wiki, and the settings it runs with. */
export interface BuildHost extends MetaHost, OutputHost {
  readonly history: History;
  readonly metaPath: string;
  readonly ignoreMeta: boolean;
  readonly prevHead: string | null;

  /** META.md synced with the history, once. */
  syncMeta(): Map<string, MetaRow>;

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
    const language = pageLanguage(host.history, original.page, meta, host.supportedLanguages);
    const frontMatter = pageFrontMatter(host, original.page, slug, language);
    const body = renderPage(host, original.page, routes.get(original.language));
    outputs.set(`${original.language}/${slug}.md`, `${frontMatter}---\n\n${body}`);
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
  for (const name of ["Home", "_Footer"]) {
    const fileName = `${name}.md`;
    if (!host.history.getTreeEntry(fileName)) {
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
    const object = host.history.getEntryObject(entry);
    if (object.type() !== "Blob") {
      continue;
    }
    const content = new Uint8Array(object.peelToBlob().content());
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
}

/**
 * Resolves the wiki once: pages, META.md, languages and routes.
 * @param host - The wiki and its settings.
 * @returns Everything the outputs and the page readers need.
 */
export const resolveWiki = (host: BuildHost): ResolvedWiki => {
  // The generated pages, and META.md synced from the history (written back
  // by the caller, not here).
  const pages = collectPages(host.history, host.ungeneratedPages);
  const meta = host.syncMeta();

  // One language matrix over the originals, so each link can carry the
  // prefix of the language it is read in.
  const originals = originalRecords(host.history, pages, meta, host.supportedLanguages);
  const versions = versionMap(originals);
  const languages = activeLanguages(versions, host.siteLanguage);
  verifyNoLanguageCollisions(originals, meta, languages);
  const routes = routesByLanguage(languages, versions, meta, host.supportedLanguages);
  const rootNames = new Set(getRootEntries(host.history).map((entry) => entry.name()));
  return { meta, originals, languages, routes, rootNames };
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
  for (const [relative, content] of redirectOutputs(host, prepared.meta)) {
    outputs.set(relative, content);
  }
  addImageAssetOutputs(outputs, host, prepared.languages);

  return outputs;
};
