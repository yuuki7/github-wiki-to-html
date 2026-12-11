import type { Metadata } from "next";
import { site } from "../site-config.ts";
import {
  buildMetadata,
  iconUrl,
  jsonLdScript,
  licenseHref,
  organizationData,
} from "./metadata-shared.ts";
import type { AlternateLink } from "../routing/urls.ts";

// A home page's head: the site's name for its title, its
// own canonical URL, and every language's home as its
// alternates. The structured data is the WebSite block.

export const homeMetadata = (data: {
  languageLinks: AlternateLink[];
  canonical: string;
  xDefaultHref: string;
}): Metadata =>
  buildMetadata({
    title: site.name,
    alternates: data.languageLinks,
    canonical: data.canonical,
    ogType: "website",
    xDefaultHref: data.xDefaultHref,
  });

export const homeJsonLd = (canonical: string): string => {
  const organization = organizationData();
  return jsonLdScript({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: canonical,
    image: iconUrl,
    license: licenseHref,
    author: organization,
    publisher: organization,
  });
};
