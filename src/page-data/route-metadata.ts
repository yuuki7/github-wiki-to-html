import type { Metadata } from "next";
import { assertNever } from "../assert.ts";
import { articleMetadata } from "./article-metadata.ts";
import { homeMetadata } from "./home-metadata.ts";
import { buildStubMetadata } from "./metadata-shared.ts";
import type { RouteView } from "./route-view.ts";

// Head metadata for a route view; not-found adds none of its own.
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
