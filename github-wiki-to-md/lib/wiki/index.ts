/**
 * The Wiki class: the Wikinder GitHub Wiki, opened from its repository, pages
 * read one at a time, the export composed on top.
 * @packageDocumentation
 */

import path from "node:path";
import { type WikiCommitBounds, WikiGit } from "../git/index.ts";
import type { WikiLanguageDetector } from "../language.ts";
import type { WikiMetaRow } from "../meta/index.ts";
import { WikiMetaAccess } from "../meta/access.ts";
import type { WikiLinkIndex, WikiLinkRoutes } from "../markdown/index.ts";
import type { WikiPageHost } from "./page.ts";
import { type WikiPage, readPage, readPages } from "./page.ts";
import { buildSourceLinkIndex } from "./page-reading.ts";
import { renderMarkdown, resolveWiki } from "./build.ts";
import { getLanguageRoutes } from "./routes.ts";
import { SPECIAL_PAGE_NAMES, type WikiSpecialPageName } from "./special.ts";
import { type WikiConfig, resolveSettings } from "./config.ts";
export type { WikiConfig } from "./config.ts";
import type { WikiOutputHost } from "./output-host.ts";
import type { WikiOutputContent } from "./write.ts";

/**
 * A GitHub Wiki repository: its pages, history and metadata, with the Markdown
 * export as one capability. Reading a page reads that page; the export is the
 * only operation that resolves the whole wiki.
 */
export class Wiki implements WikiPageHost, WikiOutputHost {
  readonly wikiGit: WikiGit;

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
  readonly detectLanguage: WikiLanguageDetector | null;

  /** The fallback language, when the caller supplied one. */
  readonly defaultLanguage: string | null;

  /** META.md as last read or synced. */

  /** META.md: rows, sync, write. */
  readonly metadata: WikiMetaAccess;

  /** The link index, built on first use and kept: the tree does not change. */
  #linkIndex: WikiLinkIndex | null = null;

  private constructor(
    wikiDirectory: string,
    wikiGit: WikiGit,
    config: WikiConfig,
    supported: string[],
    siteLanguage: string | null,
  ) {
    this.wikiGit = wikiGit;
    // The special pages are never articles; META.md is not one either when
    // it is read; the option adds further pages the caller names.
    this.ungeneratedPages = new Set([
      ...SPECIAL_PAGE_NAMES,
      ...(config.metaPath ? ["META"] : []),
      ...(config.ungeneratedPages ?? []),
    ]);
    this.unlistedPages = new Set(config.unlistedPages ?? []);
    this.ignoreMeta = config.ignoreMeta === true;
    this.prevHead = config.prevHead ?? null;
    this.siteLanguage = siteLanguage;
    this.supportedLanguages = supported;
    // META.md is this project's extension, not GitHub Wiki's: it is read only
    // when the caller names it.
    this.metaPath = config.metaPath ? path.resolve(config.metaPath) : null;
    this.metadata = new WikiMetaAccess(this);
    this.detectLanguage = config.detectLanguage ?? null;
    this.defaultLanguage = config.defaultLanguage ?? null;
  }

  /**
   * Opens a wiki repository, validating the language options once.
   * @param wikiDirectory - The wiki's local working directory (a git repository; never a URL).
   * @param options - The build's settings.
   * @returns The wiki.
   */
  static async open(wikiDirectory: string, config: WikiConfig = {}): Promise<Wiki> {
    // One absolute path, fixed at open time: a later change of the working
    // directory cannot change which repository this wiki reads.
    const absolutePath = path.resolve(wikiDirectory);
    const wikiGit = await WikiGit.open(absolutePath);
    const { supported, siteLanguage } = resolveSettings(config);
    return new Wiki(absolutePath, wikiGit, config, supported, siteLanguage);
  }

  /** The wiki's HEAD commit id. */
  get head(): string {
    return this.wikiGit.getHeadId();
  }

  // --- Reading

  /** A page's raw text, by file name. */
  getText(name: string): string {
    return this.wikiGit.getText(name);
  }

  /** The page with this slug, if the wiki has it. */
  getPage(slug: string): WikiPage | undefined {
    return readPage(this, slug);
  }

  /** The special page with this name (Home, _Header, _Footer, _Sidebar), if the wiki has it. */
  getSpecialPage(name: WikiSpecialPageName): WikiPage | undefined {
    return this.getPage(name);
  }

  /** The wiki's pages: the generated originals, and the special pages. */
  getPages(): WikiPage[] {
    return readPages(this);
  }

  /** The META.md rows, as the file holds them (empty with ignoreMeta). */
  getMeta(): ReadonlyMap<string, WikiMetaRow> {
    return this.metadata.rows();
  }

  /** META.md synchronized with the history (the whole wiki, on first use). */
  syncMeta(): Map<string, WikiMetaRow> {
    return this.metadata.sync();
  }

  /** Writes the synced rows back to the wiki's META.md, atomically. */
  writeMeta(): void {
    this.metadata.write();
  }

  /** The link index, built once. */
  getLinkIndex(): WikiLinkIndex {
    this.#linkIndex ??= buildSourceLinkIndex(this.wikiGit);
    return this.#linkIndex;
  }

  /** Whether the wiki has the file committed (HEAD holds it). */
  isCommitted(name: string): boolean {
    return this.wikiGit.getTreeEntry(name) !== null;
  }

  /** The META.md row for a slug, when META.md is in use; none otherwise. */
  getMetadata(slug: string): WikiMetaRow | undefined {
    return this.metaPath ? this.getMeta().get(slug) : undefined;
  }

  /** The link routes of one language: where internal links to each page point. */
  getRoutes(language: string): WikiLinkRoutes {
    // Redirect rows are META.md's: with no META.md there is nothing to route.
    return this.metaPath
      ? getLanguageRoutes(this.getMeta(), language, this.supportedLanguages)
      : new Map();
  }

  // --- Metadata

  // --- The export

  /** The Markdown export of every page, by path. Pure: nothing is written. */
  toMarkdown(): Map<string, WikiOutputContent> {
    this.syncMeta();
    return renderMarkdown(this, resolveWiki(this));
  }

  // --- The history queries the metadata sync reads

  getCommitBounds(page: string): WikiCommitBounds {
    return this.metadata.getCommitBounds(page);
  }
}
