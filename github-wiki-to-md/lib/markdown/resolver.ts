/**
 * One wikilink, resolved: its target canonicalized to the wiki's spelling
 * and routed to the rendered language.
 * @packageDocumentation
 */

import path from "node:path";
import { getSlug } from "../slugs.ts";
import {
  type WikiLinkIndex,
  type WikiLinkRoutes,
  escapeMarkdownText,
  escapeUrlPath,
  getImageParts,
  indexLookup,
  formatLinkDestination,
  getPipeParts,
} from "./names.ts";

/**
 * Resolves wikilinks against the wiki's name index and the rendered language's routes, either of
 * which may be absent (no canonicalization, no language prefix). Carried as one object instead of
 * threading the pair through every step.
 */
export class WikiLinkResolver {
  readonly #getLinkIndex: WikiLinkIndex | undefined;
  readonly #routes: WikiLinkRoutes | undefined;

  constructor(getLinkIndex: WikiLinkIndex | undefined, routes: WikiLinkRoutes | undefined) {
    this.#getLinkIndex = getLinkIndex;
    this.#routes = routes;
  }

  /** A wikilink's resolved target and display text. */
  splitRef(ref: string): [string, string] {
    const parts = getPipeParts(ref);
    if (parts.length >= 2) {
      return [this.resolveLinkTarget(parts[1] ?? ""), parts[0] ?? ""];
    }
    const single = parts[0] ?? "";
    if (single.startsWith("#")) {
      return [single, single.slice(1)];
    }
    return [this.resolveLinkTarget(single), single];
  }

  /** A target canonicalized to the wiki's spelling and routed. */
  resolveLinkTarget(target: string): string {
    // External, root-relative and fragment links are already what they mean.
    if (
      /^[a-z][a-z0-9+.-]*:\/\//iu.test(target) ||
      target.startsWith("/") ||
      target.startsWith("#")
    ) {
      return target;
    }

    // The anchor is kept apart: only the path names a page.
    const hash = target.indexOf("#");
    const rawPath = hash === -1 ? target : target.slice(0, hash);
    const anchor = hash === -1 ? undefined : target.slice(hash + 1);
    const name = rawPath.endsWith(".md") ? rawPath.slice(0, -".md".length) : rawPath;

    // The wiki's own spelling wins, then the folded key; the written form is
    // the fallback for a target that matches nothing.
    const canonical = this.#getLinkIndex ? indexLookup(this.#getLinkIndex.pages, name) : undefined;
    const slug = canonical ?? getSlug(name);

    // The language prefix, when the caller supplied this language's routes.
    const prefix = this.#routes
      ? (this.#routes.get(slug) ?? (canonical ? this.#routes.get(canonical) : undefined))
      : undefined;
    const resolved = `${prefix ?? ""}/${escapeUrlPath(slug)}`;
    return anchor === undefined ? resolved : `${resolved}#${anchor}`;
  }

  /** A file target canonicalized to the wiki's spelling. */
  canonicalFileName(target: string): string {
    if (!this.#getLinkIndex || /^[a-z][a-z0-9+.-]*:\/\//iu.test(target) || target.startsWith("/")) {
      return target;
    }
    return indexLookup(this.#getLinkIndex.files, target) ?? target;
  }

  /** One wikilink as a Markdown link. */
  renderAnchor(ref: string): string {
    const [href, label] = this.splitRef(ref);
    return `[${escapeMarkdownText(label)}](${formatLinkDestination(href)})`;
  }

  /** One wikilink as a Markdown image. */
  renderImage(ref: string): string {
    const [rawTarget, rawAlt] = getImageParts(ref);
    const target = this.canonicalFileName(rawTarget);
    const alt = rawAlt === "" ? path.basename(target, path.extname(target)) : rawAlt;
    return `![${escapeMarkdownText(alt)}](${formatLinkDestination(target)})`;
  }
}

/**
 * Converts one page of GitHub Wiki Markdown to GFM.
 * @param source - The wiki Markdown.
 * @param options - The wiki's name index, and the language's link routes.
 * @returns Standard GFM Markdown.
 */
