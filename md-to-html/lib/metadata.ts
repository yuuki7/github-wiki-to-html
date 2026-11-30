import type { Metadata } from "next";
import site from "../../data/site.json" with { type: "json" };
import { absoluteUrl } from "./i18n.ts";
import type { AlternateLink, ArticleMetaProps } from "./types.ts";

// A page's head, as Next's Metadata: the title, the canonical
// and alternate URLs, and the Open Graph and Twitter cards, in
// the shapes the site has always declared. The framework
// serializes this into the document's head; the two things it
// has no field for — the license link and the stylesheet — are
// links the root layout renders, and the structured data is a
// script the shell renders (see jsonLd below).

const iconUrl = absoluteUrl("/assets/images/icon.jpg");
const licenseUrl = "https://creativecommons.org/licenses/by/4.0/";

export function buildMetadata({
  title,
  alternates,
  canonical,
  ogType,
  meta,
  xDefaultHref,
}: {
  title: string;
  alternates?: AlternateLink[] | undefined;
  canonical?: string | undefined;
  ogType?: "article" | "website" | undefined;
  meta?: ArticleMetaProps | undefined;
  xDefaultHref?: string | undefined;
}): Metadata {
  const languages: Record<string, string> = {};
  for (const alternate of alternates ?? []) {
    languages[alternate.language] = absoluteUrl(alternate.href);
  }
  if (xDefaultHref) languages["x-default"] = xDefaultHref;
  return {
    title,
    authors: [{ name: meta?.author ?? site.name }],
    formatDetection: { telephone: false },
    icons: { icon: { url: "/assets/images/icon.jpg", type: "image/jpeg" } },
    alternates: {
      ...(canonical ? { canonical } : {}),
      ...(Object.keys(languages).length > 0 ? { languages } : {}),
    },
    ...(ogType && canonical
      ? {
          openGraph: {
            type: ogType,
            title,
            url: canonical,
            siteName: site.name,
            images: [{ url: iconUrl, type: "image/jpeg", alt: site.name }],
            ...(ogType === "article" && meta
              ? {
                  publishedTime: meta.creationDate,
                  ...(meta.modifiedDate
                    ? { modifiedTime: meta.modifiedDate }
                    : {}),
                  authors: [meta.author],
                }
              : {}),
          },
          twitter: { card: "summary" as const, images: [iconUrl] },
        }
      : {}),
    other: { "color-scheme": "light dark" },
  };
}

// The site's structured data, in the shapes the previous site
// declared: the WebSite block for the home page, and an Article
// block for an article. Rendered as a script by the shell.
export function jsonLd({
  title,
  language,
  canonical,
  meta,
  isHome,
}: {
  title: string;
  language: string;
  canonical?: string;
  meta?: ArticleMetaProps;
  isHome?: boolean;
}): string | null {
  const organization = {
    "@type": "Organization",
    name: site.name,
    url: absoluteUrl("/"),
    logo: iconUrl,
  };
  const data =
    isHome && canonical
      ? {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: site.name,
          url: canonical,
          image: iconUrl,
          license: licenseUrl,
          author: organization,
          publisher: organization,
        }
      : meta && canonical
        ? {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: title,
            inLanguage: language,
            mainEntityOfPage: canonical,
            license: licenseUrl,
            author: { "@type": "Person", name: meta.author },
            datePublished: meta.creationDate,
            ...(meta.modifiedDate ? { dateModified: meta.modifiedDate } : {}),
            publisher: organization,
          }
        : null;
  if (!data) return null;
  // A literal "<" in a string (a page title, an author name)
  // could close the script block early, so it is escaped; JSON
  // parsers read the escape as the same string.
  return JSON.stringify(data, null, 2).replaceAll("<", "\\u003c");
}

export const licenseHref = licenseUrl;
