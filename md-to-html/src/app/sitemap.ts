import type { MetadataRoute } from "next";
import { routeTable } from "../routing/routes";
import { buildSitemap } from "../routing/sitemap";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(routeTable());
}
