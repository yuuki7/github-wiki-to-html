// A page's front matter and its rendered body: the block the site reads,
// and the author and dates it carries.

import { stringify as stringifyYaml } from "yaml";
import { commitIsoTime } from "../history/index.ts";
import type { MetaRow } from "../meta/index.ts";
import { type LinkRoutes, render } from "../tags/index.ts";
import { WikiError } from "./errors.ts";
import type { OutputHost } from "./output-host.ts";

/**
 * Front matter as the site reads it: the opening `---` line and the YAML; the
 * caller closes it and leaves a blank line. Date values are quoted so they
 * stay strings.
 */
export const frontMatterBlock = (data: Record<string, string | boolean>): string => {
  const yaml = stringifyYaml(data, { lineWidth: 0 }).replace(
    /^(creation_date|modified_date): (?!['"])(.+)$/gmu,
    (_line, key: string, value: string) => `${key}: '${value}'`,
  );
  return `---\n${yaml}`;
};

/** One page's Markdown body, rendered to GFM with its links resolved. */
/**
 * One page's body as GFM.
 * @param host The wiki it is read from.
 * @param name The page file name.
 * @param routes The link routes of the language rendered.
 * @returns The rendered Markdown.
 */

/** One page's Markdown body, rendered to GFM with its links resolved. */
/**
 * One page's body as GFM.
 * @param host The wiki it is read from.
 * @param name The page file name.
 * @param routes The link routes of the language rendered.
 * @returns The rendered Markdown.
 */
export const renderPage = (host: OutputHost, name: string, routes?: LinkRoutes): string =>
  render(host.textFor(name), { linkIndex: host.linkIndex(), routes });

/** An article's front matter, from its META row or its git history. */
/**
 * An article's front matter.
 * @param host The wiki.
 * @param page The page file name.
 * @param meta The META rows.
 * @param language The page's effective language.
 * @returns The YAML block, the opening `---` included.
 */

/** A page's author and dates: its META row, or git history; with neither, the build fails. */
export const authorAndDates = (
  host: OutputHost,
  page: string,
  slug: string,
  row: MetaRow | undefined,
): { author: string; creationDate: string; modifiedDate: string } => {
  if (row) {
    return { author: row.author, creationDate: row.creationDate, modifiedDate: row.modifiedDate };
  }
  const bounds = host.commitBoundsFor(page);
  const first = bounds.earliest;
  const last = bounds.latest;
  if (!first || !last) {
    throw new WikiError(
      `page ${slug} has no META row and no git history; its author and dates cannot be determined`,
    );
  }
  return {
    author: last.author,
    creationDate: commitIsoTime(first.time),
    modifiedDate: commitIsoTime(last.time),
  };
};

/** A special page (Home, _Footer) in the site's language, when it has one. */
/**
 * A special page's output, in the site's language when it has one.
 * @param host The wiki.
 * @param name The page name (`Home`, `_Footer`).
 * @param fileName Its file name.
 * @param routes The language's link routes.
 * @returns Front matter, then the rendered body.
 */
