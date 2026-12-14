/**
 * The Wiki class: the Wikinder GitHub Wiki, opened from its repository, pages
 * read one at a time, the export composed on top.
 * @packageDocumentation
 */

import path from "node:path";
import { type WikiCommitBounds, WikiGit } from "./git/index.ts";
import type { WikiLanguageDetector } from "./language.ts";
import type { WikiMetaRow } from "./meta/index.ts";
import { WikiMeta } from "./meta/index.ts";
import type { WikiLinkIndex, WikiLinkRoutes } from "./markdown/index.ts";
import type { WikiPageHost } from "./page.ts";
import { WikiPage } from "./page.ts";
import { buildSourceLinkIndex, collectPages, getPageLanguage } from "./page-reading.ts";
import { renderMarkdown, resolveWiki } from "./build.ts";
import { getLanguageRoutes } from "./routes.ts";
import { SPECIAL_PAGES, isSpecial, type WikiSpecialPage } from "./special.ts";
import type { WikiOptions } from "./options.ts";
export type { WikiOptions } from "./options.ts";
import type { WikiOutputHost } from "./output-host.ts";
import type { WikiOutputContent } from "./write.ts";

/**
 * A GitHub Wiki repository: its pages, history and metadata, with the Markdown
 * export as one capability. Reading a page reads that page; the export is the
 * only operation that resolves the whole wiki.
 */
export class Wiki implements WikiPageHost, WikiOutputHost {
  readonly git: WikiGit;

  /** Pages never emitted as articles. */
  readonly specialPages: ReadonlySet<string>;

  /** Whether the committed META.md is disregarded. */
  readonly ignoreMeta: boolean;

  /** The wiki HEAD of the previous build, for an incremental META sync. */
  readonly prevHead: string | null;

  /** The site's default language. */
  readonly siteLanguage: string | null;

  /** The wiki's META.md, read and written by the build; null when none is used. */
  readonly metaFile: string | null;

  /** The language detector, when the caller supplied one. */
  readonly languageDetector: WikiLanguageDetector | null;

  /** The fallback language, when the caller supplied one. */

  /** META.md as last read or synced. */

  /** META.md: rows, sync, write. */
  readonly meta: WikiMeta;

  /** The link index, built on first use and kept: the tree does not change. */
  #linkIndex: WikiLinkIndex | null = null;

  private constructor(git: WikiGit, options: WikiOptions) {
    this.git = git;

    // The special pages are never articles; META.md is not one either when
    // it is read; the option adds further pages the caller names.
    this.specialPages = new Set([...SPECIAL_PAGES, ...(options.metaFile ? ["META"] : [])]);
    this.ignoreMeta = options.ignoreMeta === true;
    this.prevHead = options.prevHead ?? null;
    this.siteLanguage = options.siteLanguage ?? null;

    // META.md is this project's extension, not GitHub Wiki's: it is read only
    // when the caller names it.
    this.metaFile = options.metaFile ? path.resolve(options.metaFile) : null;
    this.meta = new WikiMeta(this);
    this.languageDetector = options.languageDetector ?? null;
  }

  /**
   * Opens a wiki repository, validating the language options once.
   * @param wikiDirectory - The wiki's local working directory (a git repository; never a URL).
   * @param options - The build's settings.
   * @returns The wiki.
   */
  static async open(wikiDirectory: string, options: WikiOptions = {}): Promise<Wiki> {
    // One absolute path, fixed at open time: a later change of the working
    // directory cannot change which repository this wiki reads.
    const absolutePath = path.resolve(wikiDirectory);
    const git = await WikiGit.open(absolutePath);
    return new Wiki(git, options);
  }

  /** The wiki's HEAD commit id. */
  get head(): string {
    return this.git.getHeadId();
  }

  // --- Reading

  /** A page's raw text, by file name. */
  getText(name: string): string {
    return this.git.getText(name);
  }

  /** The page with this slug, if the wiki has it. */
  getPage(slug: string): WikiPage | undefined {
    const name = `${slug}.md`;
    if (!this.git.hasFile(name)) {
      return undefined;
    }

    // A special page belongs to the site's language; another's language is
    // its META row's, a detector's, the site's -- or none.
    const language = isSpecial(slug)
      ? this.siteLanguage
      : getPageLanguage(this.git, name, this.getMetadata(slug)?.language, {
          detect: this.languageDetector,
          default: this.siteLanguage,
        });
    return new WikiPage(this, slug, name, language);
  }

  /** The special page with this name (Home, _Header, _Footer, _Sidebar), if the wiki has it. */
  getSpecialPage(name: WikiSpecialPage): WikiPage | undefined {
    return this.getPage(name);
  }

  /** The wiki's pages: the generated originals, and the special pages. */
  getPages(): WikiPage[] {
    const pages = collectPages(this.git, this.specialPages).map((name) =>
      this.getPage(name.slice(0, -".md".length)),
    );
    for (const name of SPECIAL_PAGES) {
      if (this.git.hasFile(`${name}.md`)) {
        pages.push(this.getPage(name));
      }
    }
    return pages.filter((page): page is WikiPage => page !== undefined);
  }

  /** The META.md rows, as the file holds them (empty with ignoreMeta). */
  getMeta(): ReadonlyMap<string, WikiMetaRow> {
    return this.meta.rows();
  }

  /** META.md synchronized with the history (the whole wiki, on first use). */
  syncMeta(): Map<string, WikiMetaRow> {
    return this.meta.sync();
  }

  /** Writes the synced rows back to the wiki's META.md, atomically. */
  writeMeta(): void {
    this.meta.write();
  }

  /** The link index, built once. */
  getLinkIndex(): WikiLinkIndex {
    this.#linkIndex ??= buildSourceLinkIndex(this.git);
    return this.#linkIndex;
  }

  /** Whether the wiki has the file committed (HEAD holds it). */
  isCommitted(name: string): boolean {
    return this.git.getTreeEntry(name) !== null;
  }

  /** The META.md row for a slug, when META.md is in use; none otherwise. */
  getMetadata(slug: string): WikiMetaRow | undefined {
    return this.metaFile ? this.getMeta().get(slug) : undefined;
  }

  /** The link routes of one language: where internal links to each page point. */
  getRoutes(language: string): WikiLinkRoutes {
    // Redirect rows are META.md's: with no META.md there is nothing to route.
    return this.metaFile ? getLanguageRoutes(this.getMeta(), language) : new Map();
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
    return this.meta.getCommitBounds(page);
  }
}
