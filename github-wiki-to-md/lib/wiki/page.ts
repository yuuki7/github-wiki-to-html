/**
 * One page of the wiki as a reader sees it: its identity, its raw source, and
 * its Markdown with front matter. A page is read on its own -- no whole-wiki
 * pass stands behind it -- so the reading costs what the page costs.
 * @packageDocumentation
 */

import type { LinkRoutes } from "../markdown/index.ts";
import type { History } from "../git/index.ts";
import type { LanguageDetector } from "../language.ts";
import { collectPages, pageLanguage } from "./pages.ts";
import { SPECIAL_PAGE_NAMES, isSpecialPage } from "./special.ts";
import {
  type BodyHost,
  type FrontMatterHost,
  pageFrontMatter,
  renderPage,
} from "./front-matter.ts";
import { redirectFrontMatter } from "./outputs.ts";

/** What a page reads from the wiki it belongs to. */
export interface PageHost extends FrontMatterHost, BodyHost {
  /** The link routes of one language. */
  getRoutes(language: string): LinkRoutes;

  /** The languages the site declares. */
  readonly supportedLanguages: readonly string[];

  /** The wiki's repository history. */
  readonly history: History;

  /** Pages never emitted as articles. */
  readonly ungeneratedPages: ReadonlySet<string>;

  /** The language detector, when the caller supplied one. */
  readonly detectLanguage: LanguageDetector | null;

  /** The fallback language, when the caller supplied one. */
  readonly defaultLanguage: string | null;

  /** The site's language, for the special pages. */
  readonly siteLanguage: string | null;
}

/** Options for a page's Markdown. */
export interface MarkdownOptions {
  /** Include the YAML front matter: reads the history for the dates. */
  frontMatter?: boolean;
}

/** One page: its slug, file name, language, and what it holds. */
export class Page {
  readonly slug: string;
  readonly name: string;
  readonly language: string | null;
  readonly #host: PageHost;

  constructor(host: PageHost, slug: string, name: string, language: string | null) {
    this.#host = host;
    this.slug = slug;
    this.name = name;
    this.language = language;
  }

  /** The raw GitHub Wiki Markdown, as the wiki holds it. */
  getSource(): string {
    return this.#host.getText(this.name);
  }

  /**
   * The GFM body, or with `frontMatter` the front matter too (which reads the
   * git history, and refuses an uncommitted page).
   * @param options - `frontMatter` includes the YAML block.
   * @returns The Markdown.
   */
  toMarkdown({ frontMatter = false }: MarkdownOptions = {}): string {
    if (!frontMatter) {
      return renderPage(this.#host, this.name, this.#host.getRoutes(this.language ?? ""));
    }
    const row = this.#host.getMetadata(this.slug);
    // An old name: the redirect page the export writes for it, no body.
    if (row && row.redirectTo !== null) {
      return `${redirectFrontMatter(this.#host, row)}---\n\n`;
    }
    const routes = this.#host.getRoutes(this.language ?? "");
    return `${pageFrontMatter(this.#host, this.name, this.slug, this.language)}---\n\n${renderPage(this.#host, this.name, routes)}`;
  }
}

/**
 * One page, by slug, or undefined when the wiki has no such page.
 * @param host - The wiki.
 * @param slug - The page name.
 * @returns The page.
 */
export const readPage = (host: PageHost, slug: string): Page | undefined => {
  const name = `${slug}.md`;
  if (!host.history.hasFile(name)) {
    return undefined;
  }
  // A special page belongs to the site's language; another's language is its
  // META row's, a detector's, the default's -- or none.
  const language = isSpecialPage(slug)
    ? host.siteLanguage
    : pageLanguage(host.history, name, host.getMetadata(slug)?.language, host.supportedLanguages, {
        detect: host.detectLanguage,
        default: host.defaultLanguage,
      });
  return new Page(host, slug, name, language);
};

/**
 * The wiki's pages: the generated originals, and the special pages.
 * @param host - The wiki.
 * @returns The pages, in order.
 */
export const readPages = (host: PageHost): Page[] => {
  const pages = collectPages(host.history, host.ungeneratedPages).map((name) =>
    readPage(host, name.slice(0, -".md".length)),
  );
  for (const name of SPECIAL_PAGE_NAMES) {
    if (host.history.hasFile(`${name}.md`)) {
      pages.push(readPage(host, name));
    }
  }
  return pages.filter((page): page is Page => page !== undefined);
};
