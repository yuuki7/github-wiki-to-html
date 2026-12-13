/**
 * The Wiki class: the build's settings, opening a repository, and the
 * orchestration that turns it into a Markdown tree.
 * @packageDocumentation
 */

import path from "node:path";
import { type CommitBounds, History } from "../git/index.ts";
import { normalizeLanguage } from "../language.ts";
import { type MetaHost, type MetaRow, writeMeta } from "../meta/index.ts";
import type { LinkIndex } from "../markdown/index.ts";
import { type ResolvedWiki, resolveWiki, renderMarkdown } from "./build.ts";
import { WikiError } from "./errors.ts";
import type { OutputHost } from "./output-host.ts";
import { type Page, linkIndexOf } from "./pages.ts";
import { renderPageView, renderPageViews } from "./page-views.ts";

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
  #getLinkIndex: LinkIndex | null = null;
  #resolved: ResolvedWiki | null = null;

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
    return this.history.getHeadId();
  }

  /** The names a page was renamed from. */
  getRenameHistory(page: string): string[] {
    return this.history.getRenameHistory(page);
  }

  /** The commits touching a page. */
  getCommitBounds(page: string): CommitBounds {
    return this.history.getCommitBounds(page);
  }

  /** A page's text. */
  getText(name: string): string {
    return this.history.getText(name);
  }

  /** Paths changed since a ref. */
  getChangedPaths(fromRef: string | null): string[] | null {
    return this.history.getChangedPaths(fromRef);
  }

  /** The wiki's link index, built once. */
  getLinkIndex(): LinkIndex {
    // One walk of the root entries serves every page rendered.
    this.#getLinkIndex ??= linkIndexOf(this.history);
    return this.#getLinkIndex;
  }

  /** The wiki's pages: the originals, and the special pages in the site's language. */
  getPages(): Page[] {
    return renderPageViews(this, this.#initialize());
  }

  /** The page with this slug, if the wiki has it. */
  getPage(slug: string): Page | undefined {
    return renderPageView(this, slug, this.#initialize());
  }

  /** The Markdown export of every page, by path. Pure: nothing is written. */
  toMarkdown(): Map<string, string> {
    return renderMarkdown(this, this.#initialize());
  }

  /** The META.md rows this build synced, by slug. */
  getMeta(): Map<string, MetaRow> {
    return this.#initialize().meta;
  }

  /** Writes the synced rows back to the wiki's META.md, atomically. */
  writeMeta(): void {
    const { meta } = this.#initialize();
    writeMeta(this.metaPath, meta);
  }

  /**
   * Resolves the wiki once: pages, META.md, languages and routes, kept for
   * every reader after.
   * @returns The resolved view.
   */
  #initialize(): ResolvedWiki {
    this.#resolved ??= resolveWiki(this);
    return this.#resolved;
  }
}
