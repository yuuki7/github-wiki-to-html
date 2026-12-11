import type { Metadata } from "next";
import { site } from "../site-config.ts";
import { absoluteUrl } from "../routing/urls.ts";
import type { AlternateLink } from "../routing/urls.ts";
import type { ArticleMetaProps } from "../view/article-meta.ts";

// Shared head pieces: icon, license, organization, and the Metadata
// builder. The license link and stylesheet live in the root layout.

export const iconUrl = absoluteUrl("/assets/images/icon.jpg");
export const licenseHref = "https://creativecommons.org/licenses/by/4.0/";

export const organizationData = (): Record<string, string> => ({
  "@type": "Organization",
  name: site.name,
  url: absoluteUrl("/"),
  logo: iconUrl,
});

// Head fields shared by home, article and stub metadata; telephone
// detection off, so numbers in text are not turned into phone links.
const fixedMetadata = {
  authors: [{ name: site.name }],
  formatDetection: { telephone: false },
  icons: { icon: { url: "/assets/images/icon.jpg", type: "image/jpeg" } },
  other: { "color-scheme": "light dark" },
} satisfies Metadata;

// Structured data as a script body: a literal "<" in a string could close the
// block early, so it is escaped; JSON parsers read the escape as the same string.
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

// Redirect stub head: title, target as canonical, noindex but follow; the
// body adds the meta refresh.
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
