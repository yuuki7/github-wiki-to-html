/**
 * The build's orchestration: pages, translations, routes, and every output
 * kind, from one resolved view of the wiki.
 * @packageDocumentation
 */

import type { History } from "../history/index.ts";
import { type MetaHost, type MetaRow, syncMeta } from "../meta/index.ts";
import { renderPage } from "./front-matter.ts";
import type { OutputHost } from "./output-host.ts";
import {
  articleFrontMatter,
  redirectOutputs,
  specialOutput,
  translatedOutput,
  translatedSpecialOutput,
} from "./outputs.ts";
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
  verifyTranslationCompleteness,
  versionMap,
} from "./routes.ts";
import { type TranslationRecord, loadTranslations } from "./translations.ts";
import type { LinkRoutes } from "../tags/index.ts";

/** What the build reads from the wiki, and the settings it runs with. */
export interface BuildHost extends MetaHost, OutputHost {
  readonly history: History;
  readonly metaPath: string;
  readonly ignoreMeta: boolean;
  readonly prevHead: string | null;
  readonly translationsDir: string | null;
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
 * One output per translation: a special page or a translated article.
 */
const addTranslationOutputs = (
  outputs: Map<string, string>,
  host: BuildHost,
  view: {
    translations: readonly TranslationRecord[];
    originals: ReadonlyMap<string, OriginalPage>;
    meta: ReadonlyMap<string, MetaRow>;
    routes: ReadonlyMap<string, LinkRoutes>;
  },
): void => {
  const { translations, originals, meta, routes } = view;
  for (const record of translations) {
    outputs.set(
      `${record.language}/${record.slug}.md`,
      record.special
        ? translatedSpecialOutput(host, record, routes.get(record.language))
        : translatedOutput(
            host,
            record,
            originals.get(record.slug),
            meta,
            routes.get(record.language),
          ),
    );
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
  const pages = collectPages(host.history, host.ungeneratedPages);
  const meta = syncMeta(host, pages, host.metaPath, {
    ignoreMeta: host.ignoreMeta,
    prevHead: host.prevHead,
  });

  const originals = originalRecords(host.history, pages, meta, host.supportedLanguages);
  const translations = loadTranslations(
    host.translationsDir,
    host.supportedLanguages,
    host.siteLanguage,
    originals,
  );
  const versions = versionMap(originals, translations);
  const languages = activeLanguages(versions, translations, host.siteLanguage);
  verifyNoLanguageCollisions(originals, meta, languages);
  verifyTranslationCompleteness(
    versions,
    translations,
    host.supportedLanguages,
    host.siteLanguage,
    new Set(rootEntries(host.history).map((entry) => entry.name())),
  );
  const routes = routesByLanguage(languages, versions, meta, host.supportedLanguages);

  addArticleOutputs(outputs, host, originals, meta, routes);
  addTranslationOutputs(outputs, host, { translations, originals, meta, routes });
  addSpecialOutputs(outputs, host, routes);
  for (const [relative, content] of redirectOutputs(host, meta)) {
    outputs.set(relative, content);
  }
  addImageAssetOutputs(outputs, host, languages);

  return { outputs, metaRows: meta };
};
