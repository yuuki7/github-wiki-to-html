import { defaultLanguage, siteUrl } from "../site-config.ts";

// Escapes one slug as a UTF-8 URL path segment. Kept in one
// module so links, canonical URLs and sitemaps share a spelling.
export const escapeUrlPath = (path: string): string => encodeURIComponent(path);

export const pageHref = (language: string, slug: string, translation = false): string =>
  translation ? `/${language}/${escapeUrlPath(slug)}` : `/${escapeUrlPath(slug)}`;

export const absoluteUrl = (href: string): string => (href === "/" ? siteUrl : `${siteUrl}${href}`);

export const homeHref = (language: string): string =>
  language === defaultLanguage ? "/" : `/${language}`;
