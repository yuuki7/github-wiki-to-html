/**
 * The Wiki class: the Wikinder GitHub Wiki, opened from its repository. Pages
 * are read one at a time; the whole-wiki export is composed on top of them.
 * @packageDocumentation
 */

import path from "node:path";
import { type CommitBounds, History } from "../git/index.ts";
import { normalizeLanguage } from "../language.ts";
import { type MetaHost, type MetaRow, loadMeta, syncMeta as syncMetaRows, writeMeta } from "../meta/index.ts";
import type { LinkIndex, LinkRoutes } from "../markdown/index.ts";
import { WikiError } from "./errors.ts";
import type { PageHost } from "./page.ts";
import { Page } from "./page.ts";
import { collectPages, linkIndexOf, pageLanguage, getRootEntries } from "./pages.ts";
import { renderMarkdown, resolveWiki } from "./build.ts";
import type { OutputHost } from "./output-host.ts";
import type { OutputContent } from "./write.ts";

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
 * A GitHub Wiki repository: its pages, history and metadata, with the Markdown
 * export as one capability. Reading a page reads that page; the export is the
 * only operation that resolves the whole wiki.
 */
export class Wiki implements MetaHost, PageHost, OutputHost {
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

  /** META.md as last read or synced. */
  #meta: Map<string, MetaRow> | null = null;

  /** The link index, built on first use and kept: the tree does not change. */
  #linkIndex: LinkIndex | null = null;

  private constructor(repoPath: string, history: History, options: WikiOptions, supported: string[], siteLanguage: string | null) {
    this.history = history;
    this.ungeneratedPages = new Set(options.ungeneratedPages ?? defaultUngenerated);
    this.unlistedPages = new Set(options.unlistedPages ?? []);
    this.ignoreMeta = options.ignoreMeta === true;
    this.prevHead = options.prevHead ?? null;
    this.siteLanguage = siteLanguage;
    this.supportedLanguages = supported;
    this.metaPath = path.join(repoPath, "META.md");
  }

  /**
   * Opens a wiki repository, validating the language options once.
   * @param repoPath - The repository's path.
   * @param options - The build's settings.
   * @returns The wiki.
   */
  static async open(repoPath: string, options: WikiOptions = {}): Promise<Wiki> {
    const resolved = path.resolve(repoPath);
    const history = await History.open(resolved);
    // A language that names nothing is an error, not a dropped entry.
    const supported = (options.supportedLanguages ?? []).map((code) => {
      const normalized = normalizeLanguage(code, null, options.supportedLanguages);
      if (normalized === null) {
        throw new WikiError(`supported languages entry ${JSON.stringify(code)} does not name a language`);
      }
      return normalized;
    });
    // The site language is normalized against the declared set, and must be in it.
    let siteLanguage: string | null = null;
    if (options.siteLanguage) {
      siteLanguage = normalizeLanguage(options.siteLanguage, null, supported);
      if (siteLanguage === null) {
        throw new WikiError(`site language ${JSON.stringify(options.siteLanguage)} does not name a language`);
      }
      if (supported.length > 0 && !supported.includes(siteLanguage)) {
        throw new WikiError(`site language ${JSON.stringify(siteLanguage)} is not a supported language`);
      }
    }
    return new Wiki(resolved, history, options, [...new Set(supported)], siteLanguage);
  }

  /** The wiki's HEAD commit id. */
  get head(): string {
    return this.history.getHeadId();
  }

  // --- Reading

  /** A page's raw text, by file name. */
  getText(name: string): string {
    return this.history.getText(name);
  }

  /** A page's raw GitHub Wiki Markdown, by slug. */
  getSource(slug: string): string | undefined {
    return this.history.getTreeEntry(`${slug}.md`) ? this.getText(`${slug}.md`) : undefined;
  }

  /** The page with this slug, if the wiki has it. */
  getPage(slug: string): Page | undefined {
    const name = `${slug}.md`;
    if (!this.history.getTreeEntry(name)) {
      return undefined;
    }
    const meta = this.getMeta();
    const language = slug === "Home" || slug === "_Footer" ? (this.siteLanguage ?? "") : pageLanguage(this.history, name, meta, this.supportedLanguages);
    return new Page(this, slug, name, language);
  }

  /** The wiki's pages: the generated originals, and the special pages. */
  getPages(): Page[] {
    const pages = collectPages(this.history, this.ungeneratedPages).map((name) => this.getPage(name.slice(0, -3)));
    for (const name of ["Home", "_Footer"]) {
      if (this.history.getTreeEntry(`${name}.md`)) {
        pages.push(this.getPage(name));
      }
    }
    return pages.filter((page): page is Page => page !== undefined);
  }

  /** The META.md rows, as the file holds them (empty with ignoreMeta). */
  getMeta(): ReadonlyMap<string, MetaRow> {
    this.#meta ??= loadMeta(this.metaPath, { ignoreMeta: this.ignoreMeta });
    return this.#meta;
  }

  /** The link index, built once. */
  getLinkIndex(): LinkIndex {
    this.#linkIndex ??= linkIndexOf(this.history);
    return this.#linkIndex;
  }

  /** The link routes of one language: where internal links to each page point. */
  getRoutes(language: string): LinkRoutes {
    const routes = new Map<string, string>();
    for (const row of this.getMeta().values()) {
      if (row.redirectTo !== null) {
        const own = normalizeLanguage(row.language, null, this.supportedLanguages);
        routes.set(row.slug, own === language ? "" : `/${language}`);
      }
    }
    return routes;
  }

  // --- Metadata

  /** META.md synchronized with the history (the whole wiki, on first use). */
  syncMeta(): Map<string, MetaRow> {
    this.#meta ??= syncMetaRows(this, collectPages(this.history, this.ungeneratedPages), this.metaPath, {
      ignoreMeta: this.ignoreMeta,
      prevHead: this.prevHead,
    });
    return this.#meta;
  }

  /** Writes the synced rows back to the wiki's META.md, atomically. */
  writeMeta(): void {
    const rows = this.syncMeta();
    writeMeta(this.metaPath, rows);
  }

  // --- The export

  /** The Markdown export of every page, by path. Pure: nothing is written. */
  toMarkdown(): Map<string, OutputContent> {
    this.syncMeta();
    return renderMarkdown(this, resolveWiki(this));
  }

  // --- The history queries the metadata sync reads

  getRenameHistory(page: string): string[] {
    return this.history.getRenameHistory(page);
  }

  getCommitBounds(page: string): CommitBounds {
    return this.history.getCommitBounds(page);
  }

  getChangedPaths(fromRef: string | null): string[] | null {
    return this.history.getChangedPaths(fromRef);
  }

  /** The root file names, for what the wiki holds. */
  getRootNames(): Set<string> {
    return new Set(getRootEntries(this.history).map((entry) => entry.name()));
  }
}
