import type { MetadataRoute } from "next";
import { routeTable } from "../lib/routes";
import { buildSitemap } from "../lib/sitemap";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(routeTable());
}
