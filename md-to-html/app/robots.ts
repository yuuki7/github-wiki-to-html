import type { MetadataRoute } from "next";
import { siteUrl } from "../lib/site-config";

// The site's robots file: everything may be read, and the sitemap is
// named where a crawler looks for it. Redirect stubs carry their own
// noindex, so they are not excluded here.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
