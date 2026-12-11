import type { Metadata } from "next";
import { assertNever } from "../assert.ts";
import { articleMetadata } from "./article-metadata.ts";
import { homeMetadata } from "./home-metadata.ts";
import { buildStubMetadata } from "./metadata-shared.ts";
import type { RouteView } from "./route-view.ts";

// The head of one route, as Next's Metadata, read from the same RouteView as
// the shell and the page, so it cannot describe another page. A stub declares
// its title and canonical here; not-found has none (the host's status).
export const metadataForView = (view: RouteView): Metadata => {
  switch (view.kind) {
    case "home":
      return homeMetadata(view.data);
    case "article":
      return articleMetadata(view.entry.data.title, view.data);
    case "stub":
      return buildStubMetadata({ title: view.title, targetHref: view.targetHref });
    case "redirect":
      return buildStubMetadata({
        title: view.entry.data.title,
        targetHref: view.targetHref,
      });
    case "notFound":
      return {};
    default:
      return assertNever(view);
  }
};
