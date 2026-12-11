import { defaultLanguage, siteUrl } from "../site-config.ts";

// One language version of a page; href may be relative or absolute
// depending on the caller.
export interface AlternateLink {
  language: string;
  href: string;
}

// Escape one slug as a single URL path segment, shared by links,
// canonicals and sitemaps.
export const escapeUrlPath = (path: string): string => encodeURIComponent(path);

export const pageHref = (language: string, slug: string, translation = false): string =>
  translation ? `/${language}/${escapeUrlPath(slug)}` : `/${escapeUrlPath(slug)}`;

export const absoluteUrl = (href: string): string => (href === "/" ? siteUrl : `${siteUrl}${href}`);

export const homeHref = (language: string): string =>
  language === defaultLanguage ? "/" : `/${language}`;
