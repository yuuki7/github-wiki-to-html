import type { Metadata } from "next";
import { assertNever } from "../assert.ts";
import { articleMetadata } from "./article-metadata.ts";
import { homeMetadata } from "./home-metadata.ts";
import { buildStubMetadata } from "./metadata-shared.ts";
import type { RouteView } from "./route-view.ts";

// The head of one route, as the framework's Metadata. It reads
// the same RouteView the shell and the page read, so the head
// can never describe a different page than the body shows.
// A redirect stub declares its title and canonical target here
// like any page; its body adds only the meta refresh and the
// link. The not-found page has no metadata of its own: it is
// served under the host's status.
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
