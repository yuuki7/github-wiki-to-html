import { isDefaultSpecial } from "@wikinder/github-wiki/format";
import type { SiteConfig } from "../site-config.ts";

// The fields completeness needs from an entry; redirects are ignored by type.
export interface PageVersion {
  type: string;
  slug: string;
  language?: string | undefined;
  translation?: boolean | undefined;
  listed?: boolean | undefined;
  label?: string | undefined;
}

// Missing "Slug (language)" versions: every non-translation article, and each
// default-language special page, needs every supported language. A page kept
// off the site's lists (listed: false) is not content, so needs no translation.
export const missingVersions = (entries: { data: PageVersion }[], config: SiteConfig): string[] => {
  const present = new Set<string>();
  const originals: { slug: string; language: string }[] = [];
  for (const entry of entries) {
    const { type, slug, language, translation, listed } = entry.data;
    // Unpublished pages have no URL; unlisted ones are still served.
    if (listed === false || entry.data.label === "unpublished") {
      continue;
    }
    if ((type === "article" || type === "special") && language) {
      present.add(`${language}/${slug}`);
      // Only the platform's special pages are site chrome that needs every
      // language; a caller's utility page does not.
      if (
        type === "article"
          ? !translation
          : language === config.defaultLanguage && isDefaultSpecial(slug)
      ) {
        originals.push({ slug, language });
      }
    }
  }
  const missing: string[] = [];
  for (const original of originals) {
    for (const language of config.supportedLanguages) {
      if (language !== original.language && !present.has(`${language}/${original.slug}`)) {
        missing.push(`${original.slug} (${language})`);
      }
    }
  }
  return missing.sort();
};
