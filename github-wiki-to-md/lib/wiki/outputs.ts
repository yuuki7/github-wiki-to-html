/**
 * The redirect outputs: one redirect page per META.md redirect row.
 * @packageDocumentation
 */

import type { WikiMetaRow } from "../meta/index.ts";
import { normalizeLanguage } from "../language.ts";
import { getSlug } from "../slugs.ts";
import { renderFrontMatter } from "./front-matter.ts";
import type { WikiOutputHost } from "./output-host.ts";

/**
 * A redirect row's front matter.
 * @param host - The wiki.
 * @param row - The redirect row.
 * @returns The YAML block, the opening `---` included.
 */
export const renderRedirectFrontMatter = (
  host: Pick<WikiOutputHost, "supportedLanguages">,
  row: WikiMetaRow,
): string => {
  const language = normalizeLanguage(row.language, null, host.supportedLanguages) ?? row.language;
  return renderFrontMatter({
    type: "redirect",
    title: row.title,
    slug: row.slug,
    target_slug: getSlug(row.redirectTo ?? ""),
    language,
  });
};

/**
 * One redirect page per redirect row, in the directory of the row's
 * normalized language: the language the page had under that name.
 * @param host - The wiki.
 * @param meta - The META rows.
 * @returns Output path to content.
 */
export const renderRedirectOutputs = (
  host: WikiOutputHost,
  meta: ReadonlyMap<string, WikiMetaRow>,
): Map<string, string> => {
  const outputs = new Map<string, string>();
  for (const row of meta.values()) {
    if (row.redirectTo === null) {
      continue;
    }
    const language = normalizeLanguage(row.language, null, host.supportedLanguages) ?? row.language;
    outputs.set(`${language}/${row.slug}.md`, `${renderRedirectFrontMatter(host, row)}---\n\n`);
  }
  return outputs;
};
