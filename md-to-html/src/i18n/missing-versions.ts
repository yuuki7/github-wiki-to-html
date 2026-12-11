import type { SiteConfig } from "../site-config.ts";

// The fields completeness needs from an entry; redirects are ignored by kind.
export interface PageVersion {
  kind: string;
  slug: string;
  language?: string | undefined;
  translation?: boolean | undefined;
}

// Missing "Slug (language)" versions: every non-translation article, and
// each default-language special page, needs every supported language.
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
