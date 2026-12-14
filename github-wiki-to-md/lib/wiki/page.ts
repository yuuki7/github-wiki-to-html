/**
 * One page of the wiki as a reader sees it: its identity, its raw source, and
 * its Markdown with front matter. A page is read on its own -- no whole-wiki
 * pass stands behind it -- so the reading costs what the page costs.
 * @packageDocumentation
 */

import type { WikiLinkRoutes } from "../markdown/index.ts";
import type { WikiGit } from "../git/index.ts";
import type { WikiLanguageDetector } from "../language.ts";
import { collectPages, getPageLanguage } from "./page-reading.ts";
import { DEFAULT_SPECIAL_PAGES, isDefaultSpecialPage } from "./special.ts";
import {
  type WikiBodyHost,
  type WikiFrontMatterHost,
  pageFrontMatter,
  renderPage,
} from "./front-matter.ts";
import { renderRedirectFrontMatter } from "./outputs.ts";

/** What a page reads from the wiki it belongs to. */
export interface WikiPageHost extends WikiFrontMatterHost, WikiBodyHost {
  /** The link routes of one language. */
  getRoutes(language: string): WikiLinkRoutes;

  /** The languages the site declares. */

  /** The wiki's repository history. */
  readonly wikiGit: WikiGit;

  /** Pages never emitted as articles. */
  readonly specialPages: ReadonlySet<string>;

  /** The language detector, when the caller supplied one. */
  readonly detectLanguage: WikiLanguageDetector | null;

  /** The fallback language, when the caller supplied one. */
  readonly defaultLanguage: string | null;

  /** The site's language, for the special pages. */
  readonly siteLanguage: string | null;
}

/** One page: its slug, file name, language, and what it holds. */
export class WikiPage {
  readonly slug: string;
  readonly name: string;
  readonly language: string | null;
  readonly #host: WikiPageHost;

  constructor(host: WikiPageHost, slug: string, name: string, language: string | null) {
    this.#host = host;
    this.slug = slug;
    this.name = name;
    this.language = language;
  }

  /** Whether this page is treated as a special page. */
  isSpecial(): boolean {
    return this.#host.specialPages.has(this.slug);
  }

  /** The raw GitHub Wiki Markdown, as the wiki holds it. */
  getSource(): string {
    return this.#host.getText(this.name);
  }

  /** The GFM body, internal links routed for the page's language. */
  toMarkdown(): string {
    return renderPage(this.#host, this.name, this.#host.getRoutes(this.language ?? ""));
  }

  /**
   * The YAML front matter and the GFM body. Unlike toMarkdown, this reads the
   * git history for the dates, and refuses a page that is not committed.
   * @returns The page as the site reads documents.
   */
  toYamlMarkdown(): string {
    const row = this.#host.getMetadata(this.slug);

    // An old name: the redirect page the export writes for it, no body.
    if (row && row.redirectTo !== null) {
      return `${renderRedirectFrontMatter(row)}---\n\n`;
    }
    return `${pageFrontMatter(this.#host, this.name, this.slug, this.language)}---\n\n${this.toMarkdown()}`;
  }
}

/**
 * One page, by slug, or undefined when the wiki has no such page.
 * @param host - The wiki.
 * @param slug - The page name.
 * @returns The page.
 */
export function readPage(host: WikiPageHost, slug: string): WikiPage | undefined {
  const name = `${slug}.md`;
  if (!host.wikiGit.hasFile(name)) {
    return undefined;
  }

  // A special page belongs to the site's language; another's language is its
  // META row's, a detector's, the default's -- or none.
  const language = isDefaultSpecialPage(slug)
    ? host.siteLanguage
    : getPageLanguage(host.wikiGit, name, host.getMetadata(slug)?.language, {
        detect: host.detectLanguage,
        default: host.defaultLanguage,
      });
  return new WikiPage(host, slug, name, language);
}

/**
 * The wiki's pages: the generated originals, and the special pages.
 * @param host - The wiki.
 * @returns The pages, in order.
 */
export function readPages(host: WikiPageHost): WikiPage[] {
  const pages = collectPages(host.wikiGit, host.specialPages).map((name) =>
    readPage(host, name.slice(0, -".md".length)),
  );
  for (const name of DEFAULT_SPECIAL_PAGES) {
    if (host.wikiGit.hasFile(`${name}.md`)) {
      pages.push(readPage(host, name));
    }
  }
  return pages.filter((page): page is WikiPage => page !== undefined);
}
