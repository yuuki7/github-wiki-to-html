import { z } from "zod";
import { rawSite } from "./site-language.ts";
// The site's identity as the route table and the completeness
// check need it: its name, its default language, and every
// language it is published in. The app builds this from
// data/site.json; tests build their own, so neither the table
// nor the check depends on the real site's metadata.
export interface SiteConfig {
  name: string;
  defaultLanguage: string;
  supportedLanguages: string[];
}

// data/site.json as the site consumes it, after validation.
export interface SiteMetadata {
  name: string;
  url: string;
  wikiUrl: string;
  language: string;
  languages: readonly string[];
}

const siteSchema = z
  .object({
    name: z.string().min(1),
    url: z.url({ protocol: /^https?$/u }),
    wiki_url: z.url({ protocol: /^https?$/u }),
    language: z.string().min(1),
    languages: z.array(z.string().min(1)).min(1),
  })
  .strict()
  .superRefine((site, context) => {
    const parseUrl = (value: string): URL | null => {
      try {
        return new URL(value);
      } catch {
        // The URL schema reports the malformed value itself.
        return null;
      }
    };
    for (const key of ["url", "wiki_url"] as const) {
      const url = parseUrl(site[key]);
      if (url !== null && (url.username || url.password || url.search || url.hash)) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: "must not contain credentials, a query, or a fragment",
        });
      }
    }
    if (!site.languages.includes(site.language)) {
      context.addIssue({
        code: "custom",
        path: ["languages"],
        message: "must include the default language",
      });
    }
    if (new Set(site.languages).size !== site.languages.length) {
      context.addIssue({
        code: "custom",
        path: ["languages"],
        message: "must not contain duplicates",
      });
    }
  });

export const parseSiteMetadata = (input: unknown): SiteMetadata => {
  const parsed = siteSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`data/site.json: ${parsed.error.message}`);
  }

  const { name, url, wiki_url, language, languages } = parsed.data;
  return {
    name,
    url: url.replace(/\/$/u, ""),
    wikiUrl: wiki_url.replace(/\/$/u, ""),
    language,
    languages: [...languages].sort(),
  };
};

export const site = parseSiteMetadata(rawSite);

export const siteConfig: SiteConfig = {
  name: site.name,
  defaultLanguage: site.language,
  supportedLanguages: [...site.languages],
};

export const { defaultLanguage, supportedLanguages } = siteConfig;
export const siteUrl = site.url;
