/**
 * The build's orchestration: pages, translations, routes, and every output
 * kind, from one resolved view of the wiki.
 * @packageDocumentation
 */

import type { History } from "../git/index.ts";
import { type MetaHost, type MetaRow, syncMeta } from "../meta/index.ts";
import { renderPage } from "./front-matter.ts";
import type { OutputHost } from "./output-host.ts";
import { articleFrontMatter, redirectOutputs, specialOutput } from "./outputs.ts";
import {
  type OriginalPage,
  collectPages,
  isImageAsset,
  originalRecords,
  pageLanguage,
  rootEntries,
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
}

/**
 * One output per article: front matter, then the rendered body.
 */
const addArticleOutputs = (
  outputs: Map<string, string>,
  host: BuildHost,
  originals: ReadonlyMap<string, OriginalPage>,
  meta: ReadonlyMap<string, MetaRow>,
  routes: ReadonlyMap<string, LinkRoutes>,
): void => {
  for (const [slug, original] of originals) {
    const language = pageLanguage(host.history, original.page, meta, host.supportedLanguages);
    const frontMatter = articleFrontMatter(host, original.page, meta, language);
    const body = renderPage(host, original.page, routes.get(original.language));
    outputs.set(`${original.language}/${slug}.md`, `${frontMatter}---\n\n${body}`);
  }
};

/**
 * The special pages, in the site's language when it has one.
 */
const addSpecialOutputs = (
  outputs: Map<string, string>,
  host: BuildHost,
  routes: ReadonlyMap<string, LinkRoutes>,
): void => {
  for (const name of ["Home", "_Footer"]) {
    const fileName = `${name}.md`;
    if (!host.history.treeEntry(fileName)) {
      continue;
    }
    const language = host.siteLanguage;
    const key = language ? `${language}/${fileName}` : fileName;
    outputs.set(
      key,
      specialOutput(host, name, fileName, language ? routes.get(language) : undefined),
    );
  }
};

/**
 * Image assets are language-neutral, but pages reference them by relative name,
 * so every emitted language directory gets its own copy.
 */
const addImageAssetOutputs = (
  outputs: Map<string, string>,
  host: BuildHost,
  languages: readonly string[],
): void => {
  for (const entry of rootEntries(host.history)) {
    if (!isImageAsset(entry.name())) {
      continue;
    }
    const object = host.history.entryObject(entry);
    if (object.type() !== "Blob") {
      continue;
    }
    const content = Buffer.from(object.peelToBlob().content()).toString("utf8");
    for (const language of languages) {
      outputs.set(`${language}/${entry.name()}`, content);
    }
  }
};

/** Every output the build produces, and the synced META rows to write back. */
export const buildOutputs = (
  host: BuildHost,
): { outputs: Map<string, string>; metaRows: Map<string, MetaRow> } => {
  const outputs = new Map<string, string>();

  // The generated pages, and META.md synced from the history (written back
  // by the caller, not here).
  const pages = collectPages(host.history, host.ungeneratedPages);
  const meta = syncMeta(host, pages, host.metaPath, {
    ignoreMeta: host.ignoreMeta,
    prevHead: host.prevHead,
  });

  // One language matrix over the originals, so each link can carry the
  // prefix of the language it is read in.
  const originals = originalRecords(host.history, pages, meta, host.supportedLanguages);
  const versions = versionMap(originals);
  const languages = activeLanguages(versions, host.siteLanguage);
  verifyNoLanguageCollisions(originals, meta, languages);
  const routes = routesByLanguage(languages, versions, meta, host.supportedLanguages);

  // Every output kind, into one map.
  addArticleOutputs(outputs, host, originals, meta, routes);
  addSpecialOutputs(outputs, host, routes);
  for (const [relative, content] of redirectOutputs(host, meta)) {
    outputs.set(relative, content);
  }
  addImageAssetOutputs(outputs, host, languages);

  return { outputs, metaRows: meta };
};
