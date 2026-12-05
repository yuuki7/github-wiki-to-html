import { z } from "zod";
import rawSite from "../../data/site.json" with { type: "json" };
import type { SiteConfig, SiteMetadata } from "./types.ts";

const siteSchema = z
  .object({
    name: z.string().min(1),
    url: z.url({ protocol: /^https?$/ }),
    wiki_url: z.url({ protocol: /^https?$/ }),
    language: z.string().min(1),
    languages: z.array(z.string().min(1)).min(1),
  })
  .strict()
  .superRefine((site, context) => {
    for (const key of ["url", "wiki_url"] as const) {
      let url: URL;
      try {
        url = new URL(site[key]);
      } catch {
        continue; // The URL schema reports the malformed value itself.
      }
      if (url.username || url.password || url.search || url.hash) {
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

export function parseSiteMetadata(input: unknown): SiteMetadata {
  const parsed = siteSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`data/site.json: ${parsed.error.message}`);
  }

  const { name, url, wiki_url, language, languages } = parsed.data;
  return {
    name,
    url: url.replace(/\/$/, ""),
    wikiUrl: wiki_url.replace(/\/$/, ""),
    language,
    languages: [...languages].sort(),
  };
}

export const site = parseSiteMetadata(rawSite);

export const siteConfig: SiteConfig = {
  name: site.name,
  defaultLanguage: site.language,
  supportedLanguages: [...site.languages],
};

export const defaultLanguage = siteConfig.defaultLanguage;
export const supportedLanguages = siteConfig.supportedLanguages;
export const siteUrl = site.url;
