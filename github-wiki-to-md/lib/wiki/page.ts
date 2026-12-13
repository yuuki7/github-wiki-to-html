/**
 * One page of the wiki as a reader sees it: its identity, its raw source, and
 * its Markdown with front matter. A page is read on its own -- no whole-wiki
 * pass stands behind it -- so the reading costs what the page costs.
 * @packageDocumentation
 */

import type { LinkRoutes } from "../markdown/index.ts";
import { type BodyHost, type FrontMatterHost, pageFrontMatter, renderPage } from "./front-matter.ts";
import { redirectFrontMatter } from "./outputs.ts";

/** What a page reads from the wiki it belongs to. */
export interface PageHost extends FrontMatterHost, BodyHost {
  /** The link routes of one language. */
  getRoutes(language: string): LinkRoutes;

  /** The languages the site declares. */
  readonly supportedLanguages: readonly string[];
}

/** One page: its slug, file name, language, and what it holds. */
export class Page {
  readonly slug: string;
  readonly name: string;
  readonly language: string;
  readonly #host: PageHost;

  constructor(host: PageHost, slug: string, name: string, language: string) {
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
    const routes = this.#host.getRoutes(this.language);
    return `${pageFrontMatter(this.#host, this.name, this.slug, this.language)}---\n\n${renderPage(this.#host, this.name, routes)}`;
  }
}
