import type { Metadata } from "next";
import { assertNever } from "../assert.ts";
import { articleMetadata } from "./article-metadata.ts";
import { homeMetadata } from "./home-metadata.ts";
import type { RouteView } from "./route-view.ts";

// The head of one route, as the framework's Metadata. It reads
// the same RouteView the shell and the page read, so the head
// can never describe a different page than the body shows.
// Redirect stubs and the not-found page have no metadata of
// their own: the stub renders its small head itself, and the
// not-found page is served under the host's status.
export const metadataForView = (view: RouteView): Metadata => {
  switch (view.kind) {
    case "home":
      return homeMetadata(view.data);
    case "article":
      return articleMetadata(view.entry.data.title, view.data);
    case "stub":
    case "redirect":
    case "notFound":
      return {};
    default:
      return assertNever(view);
  }
};
