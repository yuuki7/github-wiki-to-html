import type { MetadataRoute } from "next";
import { routeTable } from "../lib/routing/routes";
import { buildSitemap } from "../lib/routing/sitemap";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(routeTable());
}
