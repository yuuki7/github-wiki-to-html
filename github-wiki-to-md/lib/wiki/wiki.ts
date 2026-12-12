import fs from "node:fs";
import path from "node:path";
import { type CommitBounds, History } from "../history.ts";
import { normalizeLanguage } from "../language.ts";
import { type MetaHost, type MetaRow, syncMeta, writeMeta } from "../meta.ts";
import type { LinkIndex } from "../tags.ts";
import { WikiError } from "./errors.ts";
import {
  type OutputHost,
  articleFrontMatter,
  redirectOutputs,
  renderPage,
  specialOutput,
  translatedOutput,
  translatedSpecialOutput,
} from "./outputs.ts";
import {
  collectPages,
  isImageAsset,
  linkIndexOf,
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
import { loadTranslations } from "./translations.ts";
import { cleanupStaleFiles, verifyConfined } from "./write.ts";

/** The build's settings. Every one is optional; the defaults are the site's own conventions. */
export interface WikiOptions {
  ungeneratedPages?: ReadonlySet<string>;
  unlistedPages?: ReadonlySet<string>;
  ignoreMeta?: boolean;
  prevHead?: string | null;
  siteLanguage?: string | null;
  supportedLanguages?: readonly string[];
  translationsDir?: string | null;
}

const defaultUngenerated = new Set(["Home", "README", "LICENSE", "META", "_Footer"]);

/**
 * A GitHub Wiki repository, read for a Markdown export: a wiki repository in,
 * a Markdown tree with front matter out. The export writes articles,
 * translations, special pages, redirects and image assets, and rewrites the
 * wiki's META.md as a side effect.
 */
export class Wiki implements MetaHost, OutputHost {
  readonly #history: History;
  readonly ungeneratedPages: ReadonlySet<string>;
  readonly unlistedPages: ReadonlySet<string>;
  readonly #ignoreMeta: boolean;
  readonly #prevHead: string | null;
  readonly siteLanguage: string | null;
  readonly supportedLanguages: readonly string[];
  readonly #translationsDir: string | null;
  readonly #metaPath: string;
  #metaRows: Map<string, MetaRow> | null = null;
  #linkIndex: LinkIndex | null = null;

  private constructor(
    repoPath: string,
    history: History,
    options: WikiOptions,
    supportedLanguages: string[],
    siteLanguage: string | null,
  ) {
    this.#history = history;
    this.ungeneratedPages = new Set(options.ungeneratedPages ?? defaultUngenerated);
    this.unlistedPages = new Set(options.unlistedPages ?? []);
    this.#ignoreMeta = options.ignoreMeta === true;
    this.#prevHead = options.prevHead ?? null;
    this.siteLanguage = siteLanguage;
    this.supportedLanguages = supportedLanguages;
    this.#translationsDir = options.translationsDir ? path.resolve(options.translationsDir) : null;
    this.#metaPath = path.join(repoPath, "META.md");
  }

  /** Opens a wiki repository, validating the language options once. */
  static async open(repoPath: string, options: WikiOptions = {}): Promise<Wiki> {
    const resolved = path.resolve(repoPath);
    const history = await History.open(resolved);
    const supported = (options.supportedLanguages ?? []).map((code) => {
      const normalized = normalizeLanguage(code, null, options.supportedLanguages);
      if (normalized === null) {
        throw new WikiError(
          `supported languages entry ${JSON.stringify(code)} does not name a language`,
        );
      }
      return normalized;
    });
    let siteLanguage: string | null = null;
    if (options.siteLanguage) {
      siteLanguage = normalizeLanguage(options.siteLanguage, null, supported);
      if (siteLanguage === null) {
        throw new WikiError(
          `site language ${JSON.stringify(options.siteLanguage)} does not name a language`,
        );
      }
      if (supported.length > 0 && !supported.includes(siteLanguage)) {
        throw new WikiError(
          `site language ${JSON.stringify(siteLanguage)} is not a supported language`,
        );
      }
    }
    return new Wiki(resolved, history, options, [...new Set(supported)], siteLanguage);
  }

  /** The wiki's HEAD commit id. */
  get head(): string {
    return this.#history.headId();
  }

  renameHistoryFor(page: string): string[] {
    return this.#history.renameHistoryFor(page);
  }

  commitBoundsFor(page: string): CommitBounds {
    return this.#history.commitBoundsFor(page);
  }

  textFor(name: string): string {
    return this.#history.textFor(name);
  }

  changedPaths(fromRef: string | null): string[] | null {
    return this.#history.changedPaths(fromRef);
  }

  /** The wiki's link index, built once. */
  linkIndex(): LinkIndex {
    this.#linkIndex ??= linkIndexOf(this.#history);
    return this.#linkIndex;
  }

  /**
   * Builds the whole tree: outputs are computed in memory first, then written via
   * temp files renamed into place, so a crash mixes old and new files but never
   * tears one. Stale generated files are removed, and META.md is written back last.
   */
  build(targetDir: string): void {
    const outputs = this.computeOutputs();
    verifyConfined(targetDir, outputs);
    fs.mkdirSync(targetDir, { recursive: true });
    for (const [relative, content] of outputs) {
      const destination = path.join(targetDir, relative);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      const temp = `${destination}.tmp.${process.pid}`;
      try {
        fs.writeFileSync(temp, content);
        fs.renameSync(temp, destination);
      } finally {
        if (fs.existsSync(temp)) {
          fs.rmSync(temp);
        }
      }
    }
    cleanupStaleFiles(targetDir, outputs);
    if (this.#metaRows) {
      writeMeta(this.#metaPath, this.#metaRows);
    }
  }

  /** Every output the build would produce, as target-relative path to content. Pure: nothing is written. */
  computeOutputs(): Map<string, string> {
    const outputs = new Map<string, string>();
    const pages = collectPages(this.#history, this.ungeneratedPages);
    const meta = syncMeta(this, pages, this.#metaPath, {
      ignoreMeta: this.#ignoreMeta,
      prevHead: this.#prevHead,
    });
    this.#metaRows = meta;

    const originals = originalRecords(this.#history, pages, meta, this.supportedLanguages);
    const translations = loadTranslations(
      this.#translationsDir,
      this.supportedLanguages,
      this.siteLanguage,
      originals,
    );
    const versions = versionMap(originals, translations);
    const languages = activeLanguages(versions, translations, this.siteLanguage);
    verifyNoLanguageCollisions(originals, meta, languages);
    verifyTranslationCompleteness(
      versions,
      translations,
      this.supportedLanguages,
      this.siteLanguage,
      new Set(rootEntries(this.#history).map((entry) => entry.name())),
    );
    const routes = routesByLanguage(languages, versions, meta, this.supportedLanguages);

    for (const [slug, original] of originals) {
      const language = pageLanguage(this.#history, original.page, meta, this.supportedLanguages);
      const frontMatter = articleFrontMatter(this, original.page, meta, language);
      const body = renderPage(this, original.page, routes.get(original.language));
      outputs.set(`${original.language}/${slug}.md`, `${frontMatter}---\n\n${body}`);
    }

    for (const record of translations) {
      outputs.set(
        `${record.language}/${record.slug}.md`,
        record.special
          ? translatedSpecialOutput(this, record, routes.get(record.language))
          : translatedOutput(
              this,
              record,
              originals.get(record.slug),
              meta,
              routes.get(record.language),
            ),
      );
    }

    for (const name of ["Home", "_Footer"]) {
      const fileName = `${name}.md`;
      if (!this.#history.treeEntry(fileName)) {
        continue;
      }
      const language = this.siteLanguage;
      const key = language ? `${language}/${fileName}` : fileName;
      outputs.set(
        key,
        specialOutput(this, name, fileName, language ? routes.get(language) : undefined),
      );
    }

    for (const [relative, content] of redirectOutputs(this, meta)) {
      outputs.set(relative, content);
    }

    // Image assets are language-neutral, but pages reference them by relative
    // name, so every emitted language directory gets its own copy.
    for (const entry of rootEntries(this.#history)) {
      if (!isImageAsset(entry.name())) {
        continue;
      }
      const object = this.#history.entryObject(entry);
      if (object.type() !== "Blob") {
        continue;
      }
      const content = Buffer.from(object.peelToBlob().content()).toString("utf8");
      for (const language of languages) {
        outputs.set(`${language}/${entry.name()}`, content);
      }
    }

    return outputs;
  }
}
