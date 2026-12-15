/**
 * The Wiki class: the Wikinder GitHub Wiki, opened from its repository, pages
 * read one at a time, the export composed on top.
 * @packageDocumentation
 */

import path from "node:path";
import type { WikiCommitBounds } from "./git/index.ts";
import { WikiGit } from "./git/index.ts";
import { type WikiLanguageDetector, toLanguageDirectory } from "./language.ts";
import type { WikiMetaRow } from "./meta/row.ts";
import { WikiMeta } from "./meta/index.ts";
import type { WikiLinkIndex, WikiLinkRoutes } from "./markdown/index.ts";
import type { WikiPageHost } from "./page.ts";
import { WikiPage } from "./page.ts";
import { buildSourceLinkIndex, collectPages, getPageLanguage } from "./page-reading.ts";
import type { WikiBuildHost } from "./build-host.ts";
import { renderMarkdown, resolveWiki } from "./build.ts";
import { getLanguageRoutes } from "./routes.ts";
import { SPECIAL_PAGES, isSpecial } from "./special.ts";
import { type WikiOptions, resolveWikiOptions } from "./options.ts";
import type { WikiOutputContent } from "./write.ts";

export type { WikiOptions } from "./options.ts";
export type { WikiLanguageDetector } from "./language.ts";
export type { WikiLabel, WikiMetaRow } from "./meta/row.ts";
export type { WikiOutputContent } from "./write.ts";
export { WikiPage } from "./page.ts";
export { WikiError } from "./errors.ts";

/**
 * A GitHub Wiki repository: its pages, history and metadata, with the Markdown
 * export as one capability. Reading a page reads that page; the export and
 * the metadata sync are the operations that resolve the whole wiki.
 */
export class Wiki {
  readonly #git: WikiGit;
  readonly #meta: WikiMeta;
  readonly #metaFile: string | null;
  readonly #specialPages: ReadonlySet<string>;
  readonly #siteLanguage: string | null;
  readonly #languageDetector: WikiLanguageDetector | null;

  /** What the build and the pages read from the wiki, and nothing wider. */
  readonly #host: WikiBuildHost & WikiPageHost;

  /** The link index, built on first use and kept: the tree does not change. */
  #linkIndex: WikiLinkIndex | null = null;

  private constructor(git: WikiGit, options: WikiOptions) {
    this.#git = git;

    // Every setting is settled before anything reads one: the metadata
    // model is built from finished values, never from a half-open wiki.
    const resolved = resolveWikiOptions(git.repoPath, options);
    const { metaFile, metaSlug, ignoreMeta, prevHead } = resolved;
    this.#metaFile = metaFile;
    this.#specialPages = resolved.specialPages;
    this.#siteLanguage = resolved.siteLanguage;
    this.#languageDetector = resolved.languageDetector;
    this.#meta = new WikiMeta({ git, ...resolved });
    this.#host = {
      git,
      metaFile,
      metaSlug,
      ignoreMeta,
      prevHead,
      meta: this.#meta,
      specialPages: this.#specialPages,
      languageDetector: this.#languageDetector,
      siteLanguage: this.#siteLanguage,
      getMetaRow: (slug) => this.getMetaRow(slug),
      isCommitted: (name) => this.#isCommitted(name),
      getText: (name) => this.getText(name),
      getLinkIndex: () => this.#getLinkIndex(),
      getCommitBounds: (page) => this.#getCommitBounds(page),
      getMetaRows: () => this.getMetaRows(),
      getRoutes: (language) => this.#getRoutes(language),
    };
  }

  /**
   * Opens a wiki repository. The site language is normalized once, here:
   * an unusable value becomes "und" for every later use.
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
    return this.#git.getHeadId();
  }

  /** A page's raw text, by file name in the wiki root. */
  getText(name: string): string {
    return this.#git.getText(name);
  }

  /** The page with this slug, if the wiki has it. */
  getPage(slug: string): WikiPage | undefined {
    const name = `${slug}.md`;
    if (!this.#git.hasFile(name)) {
      return undefined;
    }

    // A special page belongs to the site's language; another's language is
    // its synced META row's, a detector's, the site's -- or none.
    const language = isSpecial(slug)
      ? toLanguageDirectory(this.#siteLanguage)
      : getPageLanguage(this.#git, name, this.getMetaRow(slug)?.language, {
          detect: this.#languageDetector,
          default: this.#siteLanguage,
        });
    return new WikiPage(this.#host, slug, name, language);
  }

  /** The wiki's pages: the generated originals, and the special pages. */
  getPages(): WikiPage[] {
    const pages = collectPages(this.#git, this.#specialPages).map((name) =>
      this.getPage(name.slice(0, -".md".length)),
    );
    for (const name of SPECIAL_PAGES) {
      if (this.#git.hasFile(`${name}.md`)) {
        pages.push(this.getPage(name));
      }
    }
    return pages.filter((page): page is WikiPage => page !== undefined);
  }

  /** The META rows as the file holds them (empty with no file or ignoreMeta). */
  getMetaRows(): Map<string, WikiMetaRow> {
    return this.#meta.getRows();
  }

  /**
   * One page's META row, synced with the history -- the row the export
   * writes its front matter from. None when no metadata file is used.
   */
  getMetaRow(slug: string): WikiMetaRow | undefined {
    return this.#metaFile ? this.#meta.sync().get(slug) : undefined;
  }

  /** META.md synchronized with the history as it stands now. */
  syncMeta(): Map<string, WikiMetaRow> {
    return this.#meta.sync(true);
  }

  /** Writes the synced rows back to the metadata file, atomically. */
  writeMeta(): void {
    this.#meta.write();
  }

  /**
   * The Markdown export of every page, by path. Pure: nothing is written.
   * The metadata is re-synced first, so the export never reads rows a
   * page read earlier left stale.
   */
  toMarkdown(): Map<string, WikiOutputContent> {
    this.#meta.sync(true);
    return renderMarkdown(this.#host, resolveWiki(this.#host));
  }

  /** Whether the wiki has the file committed (HEAD holds it). */
  #isCommitted(name: string): boolean {
    return this.#git.getTreeEntry(name) !== null;
  }

  /** The link index, built once. */
  #getLinkIndex(): WikiLinkIndex {
    this.#linkIndex ??= buildSourceLinkIndex(this.#git);
    return this.#linkIndex;
  }

  /** The commits touching a page, renames followed. */
  #getCommitBounds(page: string): WikiCommitBounds {
    return this.#git.getCommitBounds(page);
  }

  /** The link routes of one language, from the synced redirect rows. */
  #getRoutes(language: string): WikiLinkRoutes {
    if (!this.#metaFile) {
      return new Map();
    }
    return getLanguageRoutes(this.#meta.sync(), toLanguageDirectory(language) ?? "");
  }
}
