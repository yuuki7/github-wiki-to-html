import type { Metadata } from "next";
import { buildMetadata, jsonLdScript, licenseHref, organizationData } from "./metadata-shared.ts";
import type { AlternateLink } from "../routing/urls.ts";
import type { ArticleMetaProps } from "../view/article-meta.ts";

// An article page's head: the article's title, its own
// canonical URL, its versions in the other languages as
// alternates, and its dates and author in the cards. The
// structured data is the Article block.

export const articleMetadata = (
  title: string,
  data: {
    articleLinks: AlternateLink[];
    canonical: string;
    meta: ArticleMetaProps;
    xDefaultHref: string | undefined;
  },
): Metadata =>
  buildMetadata({
    title,
    alternates: data.articleLinks,
    canonical: data.canonical,
    ogType: "article",
    meta: data.meta,
    xDefaultHref: data.xDefaultHref ?? undefined,
  });

export const articleJsonLd = (data: {
  title: string;
  language: string;
  canonical: string;
  meta: ArticleMetaProps;
}): string =>
  jsonLdScript({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: data.title,
    inLanguage: data.language,
    mainEntityOfPage: data.canonical,
    license: licenseHref,
    author: { "@type": "Person", name: data.meta.author },
    datePublished: data.meta.creationDate,
    ...(data.meta.modifiedDate ? { dateModified: data.meta.modifiedDate } : {}),
    publisher: organizationData(),
  });
