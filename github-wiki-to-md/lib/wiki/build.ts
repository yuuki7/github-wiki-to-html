import fs from "node:fs";
import path from "node:path";

/**
 * The build's orchestration: pages, translations, routes, and every output
 * kind, from one resolved view of the wiki.
 * @packageDocumentation
 */

import type { WikiGit } from "../git/index.ts";
import type { WikiLanguageDetector } from "../language.ts";
import type { WikiMetaRow } from "../meta/index.ts";
import type { WikiMetaAccess } from "../meta/access.ts";
import { redirectRows } from "./redirects.ts";
import { pageFrontMatter, renderPage } from "./front-matter.ts";
import type { WikiOutputHost } from "./output-host.ts";
import { renderRedirectOutputs } from "./outputs.ts";
import type { WikiOutputContent } from "./write.ts";
import {
  type WikiOriginalPage,
  collectPages,
  isImageAsset,
  getOriginalRecords,
  getRootEntries,
} from "./page-reading.ts";
import {
  getActiveLanguages,
  getRoutesByLanguage,
  verifyNoLanguageCollisions,
  getVersionMap,
} from "./routes.ts";
import type { WikiLinkRoutes } from "../markdown/index.ts";
import { toLanguageDirectory } from "../language.ts";

/** What the build reads from the wiki, and the settings it runs with. */
export interface WikiBuildHost extends WikiOutputHost {
  readonly wikiGit: WikiGit;
  readonly metaFile: string | null;
  readonly ignoreMeta: boolean;
  readonly prevHead: string | null;

  /** META.md: rows, sync, write. */
  readonly metadata: WikiMetaAccess;

  /** The META.md row for a slug, when META.md is in use. */
  getMetadata(slug: string): WikiMetaRow | undefined;

  /** Whether the wiki has the page committed. */
  isCommitted(name: string): boolean;

  /** Pages never emitted as articles. */
  readonly specialPages: ReadonlySet<string>;

  /** The language detector, when the caller supplied one. */
  readonly detectLanguage: WikiLanguageDetector | null;

  /** The fallback language, when the caller supplied one. */
  readonly defaultLanguage: string | null;

  /** The META rows, as last read or synced. */
  getMeta(): ReadonlyMap<string, WikiMetaRow>;
}

/**
 * One output per article: front matter, then the rendered body.
 */
function addArticleOutputs(
  outputs: Map<string, WikiOutputContent>,
  host: WikiBuildHost,
  originals: ReadonlyMap<string, WikiOriginalPage>,
  routes: ReadonlyMap<string, WikiLinkRoutes>,
): void {
  for (const [slug, original] of originals) {
    // The language is the original's, when one is known: unknown pages sit
    // at the root, and their front matter carries no language.
    const language = original.language;
    const frontMatter = pageFrontMatter(host, original.page, slug, language);
    const body = renderPage(host, original.page, routes.get(language ?? ""));
    outputs.set(`${language ? `${language}/` : ""}${slug}.md`, `${frontMatter}---\n\n${body}`);
  }
}

/**
 * The special pages, in the site's language when it has one.
 */
function addSpecialOutputs(
  outputs: Map<string, WikiOutputContent>,
  host: WikiBuildHost,
  routes: ReadonlyMap<string, WikiLinkRoutes>,
): void {
  const metadataName = host.metaFile ? path.basename(host.metaFile) : null;
  for (const name of host.specialPages) {
    const fileName = `${name}.md`;

    // The metadata file is read, never exported as a page.
    if (fileName === metadataName || !host.wikiGit.hasFile(fileName)) {
      continue;
    }
    const language = toLanguageDirectory(host.siteLanguage);
    const key = language ? `${language}/${fileName}` : fileName;
    outputs.set(
      key,
      `${pageFrontMatter(host, fileName, name, language ?? "")}---\n\n${renderPage(host, fileName, language ? routes.get(language) : undefined)}`,
    );
  }
}

/**
 * Image assets are language-neutral, but pages reference them by relative name,
 * so every emitted language directory gets its own copy.
 */
function addImageAssetOutputs(
  outputs: Map<string, WikiOutputContent>,
  host: WikiBuildHost,
  languages: readonly string[],
): void {
  for (const entry of getRootEntries(host.wikiGit)) {
    if (!isImageAsset(entry.name())) {
      continue;
    }
    const content = new Uint8Array(fs.readFileSync(path.join(host.wikiGit.repoPath, entry.name())));
    for (const language of languages) {
      outputs.set(`${language}/${entry.name()}`, content);
    }
  }
}

/** What one build resolves before it renders anything: pages, metadata, languages and link routes. */
export interface WikiResolvedWiki {
  /** The rows of META.md, synced from the history. */
  meta: Map<string, WikiMetaRow>;

  /** The original pages, by slug. */
  originals: Map<string, WikiOriginalPage>;

  /** The languages with output. */
  languages: string[];

  /** The link routes of each language. */
  routes: Map<string, WikiLinkRoutes>;

  /** The root file names: what the wiki holds. */
  rootNames: Set<string>;

  /** The redirect rows: META.md's, or (with no META.md) read from the rename history. */
  redirects: Map<string, WikiMetaRow>;
}

/**
 * Resolves the wiki once: pages, META.md, languages and routes.
 * @param host - The wiki and its settings.
 * @returns Everything the outputs and the page readers need.
 */
export function resolveWiki(host: WikiBuildHost): WikiResolvedWiki {
  // The generated pages, and (when one is configured) META.md synced from
  // the history; the caller writes it back, not here.
  const pages = collectPages(host.wikiGit, host.specialPages);
  const meta = host.metadata.sync();

  // One language matrix over the originals, so each link can carry the
  // prefix of the language it is read in.
  const originals = getOriginalRecords(host.wikiGit, pages, meta, {
    detect: host.detectLanguage,
    default: host.defaultLanguage,
  });
  const versions = getVersionMap(originals);
  const languages = getActiveLanguages(versions, host.siteLanguage);
  verifyNoLanguageCollisions(originals, meta, languages);
  const redirects = redirectRows(host.metadata, pages, meta, originals);
  const routes = getRoutesByLanguage(languages, versions, redirects);
  const rootNames = new Set(getRootEntries(host.wikiGit).map((entry) => entry.name()));
  return { meta, originals, languages, routes, rootNames, redirects };
}

/**
 * Every output of a prepared wiki.
 * @param host - The wiki and its settings.
 * @param prepared - The resolved pages and routes.
 * @returns Output path to content.
 */
export function renderMarkdown(
  host: WikiBuildHost,
  prepared: WikiResolvedWiki,
): Map<string, WikiOutputContent> {
  const outputs = new Map<string, WikiOutputContent>();

  // Every output kind, into one map.
  addArticleOutputs(outputs, host, prepared.originals, prepared.routes);
  addSpecialOutputs(outputs, host, prepared.routes);
  for (const [relative, content] of renderRedirectOutputs(prepared.redirects)) {
    outputs.set(relative, content);
  }
  addImageAssetOutputs(outputs, host, prepared.languages);

  return outputs;
}
