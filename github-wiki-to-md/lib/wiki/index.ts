/**
 * The Wiki class: the build's settings, opening a repository, and the
 * orchestration that turns it into a Markdown tree.
 * @packageDocumentation
 */

import path from "node:path";
import { type CommitBounds, History } from "../git/index.ts";
import { normalizeLanguage } from "../language.ts";
import type { MetaHost } from "../meta/index.ts";
import type { LinkIndex } from "../markdown/index.ts";
import { type PreparedWiki, prepareWiki, renderOutputs } from "./build.ts";
import { WikiError } from "./errors.ts";
import type { OutputHost } from "./output-host.ts";
import { type WikiPage, linkIndexOf } from "./pages.ts";
import { pageView, pageViews } from "./page-views.ts";
import { writeOutputs } from "./write.ts";

/** The build's settings. Every one is optional; the defaults are the site's own conventions. */
export interface WikiOptions {
  ungeneratedPages?: ReadonlySet<string>;
  unlistedPages?: ReadonlySet<string>;
  ignoreMeta?: boolean;
  prevHead?: string | null;
  siteLanguage?: string | null;
  supportedLanguages?: readonly string[];
}

const defaultUngenerated = new Set(["Home", "README", "LICENSE", "META", "_Footer"]);

/**
 * The Wikinder GitHub Wiki: its repository, pages, history and metadata, with
 * the Markdown export as one capability. The export writes articles, special
 * pages, redirects and image assets, and rewrites the wiki's META.md as a side
 * effect. Translations are not its business: the site composes them.
 */
export class Wiki implements MetaHost, OutputHost {
  readonly history: History;

  /** Pages never emitted as articles. */
  readonly ungeneratedPages: ReadonlySet<string>;

  /** Pages kept out of the home list. */
  readonly unlistedPages: ReadonlySet<string>;

  /** Whether the committed META.md is disregarded. */
  readonly ignoreMeta: boolean;

  /** The wiki HEAD of the previous build, for an incremental META sync. */
  readonly prevHead: string | null;

  /** The site's default language. */
  readonly siteLanguage: string | null;

  /** The languages the site declares. */
  readonly supportedLanguages: readonly string[];

  /** The wiki's META.md, read and written by the build. */
  readonly metaPath: string;

  /** The link index, built on first use and kept: the tree does not change. */
  #linkIndex: LinkIndex | null = null;
  #prepared: PreparedWiki | null = null;

  /** Takes the resolved settings; `open` is the entry that validates them. */
  private constructor(
    repoPath: string,
    history: History,
    options: WikiOptions,
    supportedLanguages: string[],
    siteLanguage: string | null,
  ) {
    this.history = history;

    // Sets, not the caller's collections: the build reads them as fixed.
    this.ungeneratedPages = new Set(options.ungeneratedPages ?? defaultUngenerated);
    this.unlistedPages = new Set(options.unlistedPages ?? []);
    this.ignoreMeta = options.ignoreMeta === true;
    this.prevHead = options.prevHead ?? null;
    this.siteLanguage = siteLanguage;
    this.supportedLanguages = supportedLanguages;

    // META.md belongs to the repository's root, like the pages it describes.
    this.metaPath = path.join(repoPath, "META.md");
  }

  /** Opens a wiki repository, validating the language options once. */
  static async open(repoPath: string, options: WikiOptions = {}): Promise<Wiki> {
    const resolved = path.resolve(repoPath);
    const history = await History.open(resolved);

    // A language that names nothing is an error, not a dropped entry: the
    // caller meant something by it.
    const supported = (options.supportedLanguages ?? []).map((code) => {
      const normalized = normalizeLanguage(code, null, options.supportedLanguages);
      if (normalized === null) {
        throw new WikiError(
          `supported languages entry ${JSON.stringify(code)} does not name a language`,
        );
      }
      return normalized;
    });

    // The site language is normalized against the declared set, and must be
    // part of it: the original special pages belong to it.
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

    // Duplicates collapse: a language listed twice is one language.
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
    // One walk of the root entries serves every page rendered.
    this.#linkIndex ??= linkIndexOf(this.history);
    return this.#linkIndex;
  }

  /** The wiki's pages: the originals, and the special pages in the site's language. */
  getPages(): WikiPage[] {
    return pageViews(this, this.#preparedWiki());
  }

  /** The page with this slug, if the wiki has it. */
  getPage(slug: string): WikiPage | undefined {
    return pageView(this, slug, this.#preparedWiki());
  }

  /** The wiki resolved once, for the page readers and the export alike. */
  #preparedWiki(): PreparedWiki {
    this.#prepared ??= prepareWiki(this);
    return this.#prepared;
  }

  /** Exports the wiki as a Markdown tree: writes every output, removes stale ones, then META.md. */
  exportMarkdown(targetDir: string): void {
    const prepared = this.#preparedWiki();
    writeOutputs(targetDir, renderOutputs(this, prepared), this.metaPath, prepared.meta);
  }

  /** Every output the build would produce. Pure: nothing is written. */
  computeOutputs(): Map<string, string> {
    return renderOutputs(this, this.#preparedWiki());
  }
}
