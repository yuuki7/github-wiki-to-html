/**
 * The Wiki class: the Wikinder GitHub Wiki, opened from its repository, pages
 * read one at a time, the export composed on top.
 * @packageDocumentation
 */

import path from "node:path";
import { type CommitBounds, History } from "../git/index.ts";
import type { LanguageDetector } from "../language.ts";
import type { MetaRow } from "../meta/index.ts";
import { MetaAccess } from "../meta/access.ts";
import type { LinkIndex, LinkRoutes } from "../markdown/index.ts";
import type { PageHost } from "./page.ts";
import { type Page, readPage, readPages } from "./page.ts";
import { collectPages, linkIndexOf, pageLanguage } from "./pages.ts";
import { renderMarkdown, resolveWiki } from "./build.ts";
import { routesForLanguage } from "./routes.ts";
import { SPECIAL_PAGE_NAMES, type SpecialPageName, isSpecialPage } from "./special.ts";
import { type WikiOptions, resolveSettings } from "./settings.ts";
export type { WikiOptions } from "./settings.ts";
import type { OutputHost } from "./output-host.ts";
import type { OutputContent } from "./write.ts";

/**
 * A GitHub Wiki repository: its pages, history and metadata, with the Markdown
 * export as one capability. Reading a page reads that page; the export is the
 * only operation that resolves the whole wiki.
 */
export class Wiki implements PageHost, OutputHost {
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

  /** The wiki's META.md, read and written by the build; null when none is used. */
  readonly metaPath: string | null;

  /** The language detector, when the caller supplied one. */
  readonly detectLanguage: LanguageDetector | null;

  /** The fallback language, when the caller supplied one. */
  readonly defaultLanguage: string | null;

  /** META.md as last read or synced. */

  /** META.md: rows, sync, write. */
  readonly metadata: MetaAccess;

  /** The link index, built on first use and kept: the tree does not change. */
  #linkIndex: LinkIndex | null = null;

  private constructor(
    repoPath: string,
    history: History,
    options: WikiOptions,
    supported: string[],
    siteLanguage: string | null,
  ) {
    this.history = history;
    // The special pages are never articles; META.md is not one either when
    // it is read; the option adds further pages the caller names.
    this.ungeneratedPages = new Set([
      ...SPECIAL_PAGE_NAMES,
      ...(options.metaPath ? ["META"] : []),
      ...(options.ungeneratedPages ?? []),
    ]);
    this.unlistedPages = new Set(options.unlistedPages ?? []);
    this.ignoreMeta = options.ignoreMeta === true;
    this.prevHead = options.prevHead ?? null;
    this.siteLanguage = siteLanguage;
    this.supportedLanguages = supported;
    // META.md is this project's extension, not GitHub Wiki's: it is read only
    // when the caller names it.
    this.metaPath = options.metaPath ? path.resolve(options.metaPath) : null;
    this.metadata = new MetaAccess(this);
    this.detectLanguage = options.detectLanguage ?? null;
    this.defaultLanguage = options.defaultLanguage ?? null;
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
    const { supported, siteLanguage } = resolveSettings(options);
    return new Wiki(resolved, history, options, supported, siteLanguage);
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

  /** The page with this slug, if the wiki has it. */
  getPage(slug: string): Page | undefined {
    return readPage(this, slug);
  }

  /** The special page with this name (Home, _Header, _Footer, _Sidebar), if the wiki has it. */
  getSpecialPage(name: SpecialPageName): Page | undefined {
    return this.getPage(name);
  }

  /** The wiki's pages: the generated originals, and the special pages. */
  getPages(): Page[] {
    return readPages(this);
  }

  /** The META.md rows, as the file holds them (empty with ignoreMeta). */
  getMeta(): ReadonlyMap<string, MetaRow> {
    return this.metadata.rows();
  }

  /** META.md synchronized with the history (the whole wiki, on first use). */
  syncMeta(): Map<string, MetaRow> {
    return this.metadata.sync();
  }

  /** Writes the synced rows back to the wiki's META.md, atomically. */
  writeMeta(): void {
    this.metadata.write();
  }

  /** The link index, built once. */
  getLinkIndex(): LinkIndex {
    this.#linkIndex ??= linkIndexOf(this.history);
    return this.#linkIndex;
  }

  /** Whether the wiki holds a file. */
  hasPage(name: string): boolean {
    return this.history.getTreeEntry(name) !== null;
  }

  /** The Markdown pages this build generates. */
  generatedPages(): string[] {
    return collectPages(this.history, this.ungeneratedPages);
  }

  /** The language of a page, by file name: a special page's is the site's. */
  pageLanguage(name: string): string | null {
    const slug = name.replace(/\.md$/u, "");
    if (isSpecialPage(slug)) {
      return this.siteLanguage;
    }
    return pageLanguage(this.history, name, this.getMeta(), this.supportedLanguages, {
      detect: this.detectLanguage,
      default: this.defaultLanguage,
    });
  }

  /** The link routes of one language: where internal links to each page point. */
  getRoutes(language: string): LinkRoutes {
    return routesForLanguage(this.getMeta(), language, this.supportedLanguages);
  }

  // --- Metadata

  // --- The export

  /** The Markdown export of every page, by path. Pure: nothing is written. */
  toMarkdown(): Map<string, OutputContent> {
    this.syncMeta();
    return renderMarkdown(this, resolveWiki(this));
  }

  // --- The history queries the metadata sync reads

  getCommitBounds(page: string): CommitBounds {
    return this.metadata.getCommitBounds(page);
  }
}
