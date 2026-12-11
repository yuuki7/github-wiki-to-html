import type { SiteConfig } from "../site-config.ts";

// A page version, as the content entries carry it. Redirects
// carry no language and are not versions of a page.
export interface PageVersion {
  kind: string;
  slug: string;
  language?: string | undefined;
  translation?: boolean | undefined;
}

// The versions of pages that are missing from the given entries,
// as "Slug (language)" strings. Every original — an article not
// marked as a translation, or a special page in the default
// language — must exist in every supported language: pages link
// to every language's version unconditionally, so a missing
// version would leave dead links. The build refuses instead.
export const missingVersions = (entries: { data: PageVersion }[], config: SiteConfig): string[] => {
  const present = new Set<string>();
  const originals: { slug: string; language: string }[] = [];
  for (const entry of entries) {
    const { kind, slug, language, translation } = entry.data;
    if ((kind === "article" || kind === "special") && language) {
      present.add(`${language}/${slug}`);
      if (kind === "article" ? !translation : language === config.defaultLanguage) {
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
