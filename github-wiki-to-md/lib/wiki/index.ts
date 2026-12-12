/**
 * The Wiki class: the build's settings, opening a repository, and the
 * orchestration that turns it into a Markdown tree.
 * @packageDocumentation
 */

import path from "node:path";
import { type CommitBounds, History } from "../history/index.ts";
import { normalizeLanguage } from "../language.ts";
import type { MetaHost } from "../meta/index.ts";
import type { LinkIndex } from "../tags/index.ts";
import { buildOutputs } from "./build.ts";
import { WikiError } from "./errors.ts";
import type { OutputHost } from "./output-host.ts";
import { linkIndexOf } from "./pages.ts";
import { writeOutputs } from "./write.ts";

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
  readonly history: History;
  /** Pages never emitted as articles. */
  readonly ungeneratedPages: ReadonlySet<string>;
  /** Pages kept out of the home list. */
  readonly unlistedPages: ReadonlySet<string>;
  readonly ignoreMeta: boolean;
  readonly prevHead: string | null;
  /** The site's default language. */
  readonly siteLanguage: string | null;
  /** The languages the site declares. */
  readonly supportedLanguages: readonly string[];
  readonly translationsDir: string | null;
  readonly metaPath: string;
  #linkIndex: LinkIndex | null = null;

  private constructor(
    repoPath: string,
    history: History,
    options: WikiOptions,
    supportedLanguages: string[],
    siteLanguage: string | null,
  ) {
    this.history = history;
    this.ungeneratedPages = new Set(options.ungeneratedPages ?? defaultUngenerated);
    this.unlistedPages = new Set(options.unlistedPages ?? []);
    this.ignoreMeta = options.ignoreMeta === true;
    this.prevHead = options.prevHead ?? null;
    this.siteLanguage = siteLanguage;
    this.supportedLanguages = supportedLanguages;
    this.translationsDir = options.translationsDir ? path.resolve(options.translationsDir) : null;
    this.metaPath = path.join(repoPath, "META.md");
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
    return this.history.headId();
  }

  /** The names a page was renamed from. */
  renameHistoryFor(page: string): string[] {
    return this.history.renameHistoryFor(page);
  }

  /** The commits touching a page. */
  commitBoundsFor(page: string): CommitBounds {
    return this.history.commitBoundsFor(page);
  }

  /** A page's text. */
  textFor(name: string): string {
    return this.history.textFor(name);
  }

  /** Paths changed since a ref. */
  changedPaths(fromRef: string | null): string[] | null {
    return this.history.changedPaths(fromRef);
  }

  /** The wiki's link index, built once. */
  linkIndex(): LinkIndex {
    this.#linkIndex ??= linkIndexOf(this.history);
    return this.#linkIndex;
  }

  /**
   * Builds the whole tree: outputs are computed in memory first, then written via
   * temp files renamed into place, so a crash mixes old and new files but never
   * tears one. Stale generated files are removed, and META.md is written back last.
   */
  /** Writes every output, then removes stale ones, then META.md. */
  build(targetDir: string): void {
    const { outputs, metaRows } = buildOutputs(this);
    writeOutputs(targetDir, outputs, this.metaPath, metaRows);
  }

  /** Every output the build would produce. Pure: nothing is written. */
  computeOutputs(): Map<string, string> {
    return buildOutputs(this).outputs;
  }
}
