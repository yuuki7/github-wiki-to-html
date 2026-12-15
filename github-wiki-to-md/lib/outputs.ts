/**
 * The redirect outputs: one redirect page per META.md redirect row.
 * @packageDocumentation
 */

import type { WikiMetaRow } from "./meta/row.ts";
import { getSlug } from "./slugs.ts";
import { toLanguageDirectory } from "./language.ts";
import { renderFrontMatter } from "./front-matter.ts";

/**
 * A redirect row's front matter.
 * @param host - The wiki.
 * @param row - The redirect row.
 * @returns The YAML block, the opening `---` included.
 */
export function renderRedirectFrontMatter(row: WikiMetaRow): string {
  // Empty stays no language; an unusable value becomes "und".
  const language = toLanguageDirectory(row.language) ?? "";
  return renderFrontMatter({
    type: "redirect",
    title: row.title,
    slug: row.slug,
    target_slug: getSlug(row.redirectTo ?? ""),
    language,
    ...(row.label ? { label: row.label } : {}),
  });
}

/**
 * One redirect page per redirect row, in the directory of the row's
 * normalized language: the language the page had under that name.
 * @param meta - The META rows.
 * @returns Output path to content.
 */
export function renderRedirectOutputs(meta: ReadonlyMap<string, WikiMetaRow>): Map<string, string> {
  const outputs = new Map<string, string>();
  for (const row of meta.values()) {
    if (row.redirectTo === null) {
      continue;
    }
    const language = toLanguageDirectory(row.language);
    const directory = language ? `${language}/` : "";
    outputs.set(`${directory}${row.slug}.md`, `${renderRedirectFrontMatter(row)}---\n\n`);
  }
  return outputs;
}
