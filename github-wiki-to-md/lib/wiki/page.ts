/**
 * One page of the wiki as a reader sees it: its identity, its raw source, and
 * its Markdown with front matter. A page is read on its own -- no whole-wiki
 * pass stands behind it -- so the reading costs what the page costs.
 * @packageDocumentation
 */

import type { LinkRoutes } from "../markdown/index.ts";
import { SPECIAL_PAGE_NAMES } from "./special.ts";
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

  /** Whether the wiki holds a file. */
  hasPage(name: string): boolean;

  /** The Markdown pages this build generates. */
  generatedPages(): string[];

  /** The language of a page, by file name. */
  pageLanguage(name: string): string | null;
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

  /** The page's front matter (the opening `---` included) and its GFM body. */
  toMarkdown(): string {
    const row = this.#host.getMeta().get(this.slug);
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
  return host.hasPage(name) ? new Page(host, slug, name, host.pageLanguage(name)) : undefined;
};

/**
 * The wiki's pages: the generated originals, and the special pages.
 * @param host - The wiki.
 * @returns The pages, in order.
 */
export const readPages = (host: PageHost): Page[] => {
  const pages = host.generatedPages().map((name) => readPage(host, name.slice(0, -".md".length)));
  for (const name of SPECIAL_PAGE_NAMES) {
    if (host.hasPage(`${name}.md`)) {
      pages.push(readPage(host, name));
    }
  }
  return pages.filter((page): page is Page => page !== undefined);
};
