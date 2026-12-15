/**
 * The build's orchestration: pages, routes, and every output kind, from
 * one resolved view of the wiki.
 * @packageDocumentation
 */

import fs from "node:fs";
import path from "node:path";
import type { WikiBuildHost, WikiResolvedWiki } from "./build-host.ts";
import { getRedirectRows } from "./redirects.ts";
import { getPageFrontMatter, renderPage } from "./front-matter.ts";
import { renderRedirectOutputs } from "./outputs.ts";
import { WikiError } from "./errors.ts";
import { getBasenameSlug } from "./page-reading.ts";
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
import type { WikiLinkRoutes } from "./markdown/index.ts";
import { toLanguageDirectory } from "./language.ts";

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
    const frontMatter = getPageFrontMatter(host, original.page, slug, language);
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
  for (const name of host.specialPages) {
    const fileName = `${name}.md`;

    // The metadata file is read, never exported as a page.
    if (name === host.metaSlug || !host.git.hasFile(fileName)) {
      continue;
    }
    const language = toLanguageDirectory(host.siteLanguage);
    const key = language ? `${language}/${fileName}` : fileName;
    outputs.set(
      key,
      `${getPageFrontMatter(host, fileName, name, language ?? "")}---\n\n${renderPage(host, fileName, language ? routes.get(language) : undefined)}`,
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
  directories: readonly string[],
): void {
  for (const entry of getRootEntries(host.git)) {
    if (!isImageAsset(entry.name())) {
      continue;
    }
    const content = new Uint8Array(fs.readFileSync(path.join(host.git.repoPath, entry.name())));
    for (const directory of directories) {
      // A copy per directory: one output's bytes are no other output's.
      outputs.set(directory ? `${directory}/${entry.name()}` : entry.name(), content.slice());
    }
  }
}

/**
 * The directories an image asset is copied to: every emitted language,
 * and the root when a languageless page sits there referencing it.
 */
function getAssetDirectories(host: WikiBuildHost, prepared: WikiResolvedWiki): string[] {
  const directories = new Set(prepared.languages);
  const languageless =
    [...prepared.originals.values()].some((original) => original.language === null) ||
    [...prepared.redirects.values()].some((row) => toLanguageDirectory(row.language) === null) ||
    (host.siteLanguage === null &&
      [...host.specialPages].some((name) => host.git.hasFile(`${name}.md`)));
  if (languageless) {
    directories.add("");
  }
  return [...directories];
}

/**
 * Resolves the wiki once: pages, META.md, languages and routes.
 * @param host - The wiki and its settings.
 * @returns Everything the outputs and the page readers need.
 */
export function resolveWiki(host: WikiBuildHost): WikiResolvedWiki {
  // The generated pages, and (when one is configured) META.md synced from
  // the history; the caller writes it back, not here.
  const pages = collectPages(host.git, host.specialPages);
  for (const page of pages) {
    if (!host.isCommitted(page)) {
      throw new WikiError(
        `page ${getBasenameSlug(page)} is not committed; the export cannot state its author and dates`,
      );
    }
  }
  const meta = host.meta.sync();

  // One language matrix over the originals, so each link can carry the
  // prefix of the language it is read in.
  const originals = getOriginalRecords(host.git, pages, meta, {
    detect: host.languageDetector,
    default: host.siteLanguage,
  });
  const versions = getVersionMap(originals);
  const languages = getActiveLanguages(versions, host.siteLanguage);
  verifyNoLanguageCollisions(originals, meta, languages);
  const redirects = getRedirectRows(
    {
      metaFile: host.metaFile,
      specialPages: host.specialPages,
      getRenameHistory: (page) => host.git.getRenameHistory(page),
    },
    pages,
    meta,
    originals,
  );
  const routes = getRoutesByLanguage(languages, versions, redirects);
  const rootNames = new Set(getRootEntries(host.git).map((entry) => entry.name()));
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
  addImageAssetOutputs(outputs, host, getAssetDirectories(host, prepared));

  return outputs;
}
