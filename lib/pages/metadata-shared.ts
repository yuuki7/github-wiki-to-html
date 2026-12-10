import type { Metadata } from "next";
import { site } from "../site-config.ts";
import { absoluteUrl } from "../routing/urls.ts";
import type { AlternateLink } from "../routing/urls.ts";
import type { ArticleMetaProps } from "../view/article-meta.ts";

// What the home and article heads share: the icon and the
// license every page declares, the organization both kinds
// of structured data name, and the Metadata builder itself.
// A page's head, as Next's Metadata: the title, the canonical
// and alternate URLs, and the Open Graph and Twitter cards,
// in the shapes the site has always declared. The framework
// serializes this into the document's head; the two things
// it has no field for — the license link and the stylesheet —
// are links the root layout renders, and the structured data
// is a script the shell renders (see the jsonLd builders in
// home-metadata.ts and article-metadata.ts).

export const iconUrl = absoluteUrl("/assets/images/icon.jpg");
export const licenseHref = "https://creativecommons.org/licenses/by/4.0/";

export const organizationData = (): Record<string, string> => ({
  "@type": "Organization",
  name: site.name,
  url: absoluteUrl("/"),
  logo: iconUrl,
});

// The part of the head every page has, whatever it serves.
const fixedMetadata = {
  authors: [{ name: site.name }],
  formatDetection: { telephone: false },
  icons: { icon: { url: "/assets/images/icon.jpg", type: "image/jpeg" } },
  other: { "color-scheme": "light dark" },
} satisfies Metadata;

// Structured data as a script body. A literal "<" in a
// string (a page title, an author name) could close the
// script block early, so it is escaped; JSON parsers read
// the escape as the same string.
export const jsonLdScript = (data: Record<string, unknown>): string =>
  JSON.stringify(data, null, 2).replaceAll("<", "\\u003c");

export const buildMetadata = ({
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
}): Metadata => {
  const languages: Record<string, string> = {};
  for (const alternate of alternates ?? []) {
    languages[alternate.language] = absoluteUrl(alternate.href);
  }
  if (xDefaultHref) {
    languages["x-default"] = xDefaultHref;
  }
  return {
    ...fixedMetadata,
    title,
    ...(meta ? { authors: [{ name: meta.author }] } : {}),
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
                  ...(meta.modifiedDate ? { modifiedTime: meta.modifiedDate } : {}),
                  authors: [meta.author],
                }
              : {}),
          },
          twitter: { card: "summary" as const, images: [iconUrl] },
        }
      : {}),
  };
};

// A redirect stub's head: its title, the target as its canonical
// URL, and no indexing. The stub's own body adds the meta refresh
// that sends the reader on.
export const buildStubMetadata = ({
  title,
  targetHref,
}: {
  title: string;
  targetHref: string;
}): Metadata => ({
  ...fixedMetadata,
  title,
  alternates: { canonical: absoluteUrl(targetHref) },
  robots: { index: false, follow: true },
});
