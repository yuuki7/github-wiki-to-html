import { defaultLanguage, siteUrl } from "../site-config.ts";

// Escapes one slug as a UTF-8 URL path segment. Kept in one
// module so links, canonical URLs and sitemaps share a spelling.
export function escapeUrlPath(path: string): string {
  return encodeURIComponent(path);
}

export function pageHref(
  language: string,
  slug: string,
  translation = false,
): string {
  return translation
    ? `/${language}/${escapeUrlPath(slug)}`
    : `/${escapeUrlPath(slug)}`;
}

export function absoluteUrl(href: string): string {
  return href === "/" ? siteUrl : `${siteUrl}${href}`;
}

export function homeHref(language: string): string {
  return language === defaultLanguage ? "/" : `/${language}`;
}
