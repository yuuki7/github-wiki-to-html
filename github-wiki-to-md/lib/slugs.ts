/**
 * WikiPage titles and slugs, the way gollum's page files do it: trimmed, spaces become hyphens,
 * everything else passes through. The transform is lossy by design -- a literal hyphen is
 * indistinguishable from a mapped space -- so getTitle turns every hyphen back into a space and
 * no round trip is assumed.
 * @packageDocumentation
 */

/**
 * A title's slug, gollum's way: spaces to hyphens, the rest untouched.
 * @param title - The page title.
 * @returns The slug.
 */
export function getSlug(title: string): string {
  return title.trim().replaceAll(" ", "-");
}

/**
 * A slug's title: hyphens read as spaces, lossy by design.
 * @param slug - The page slug.
 * @returns The title.
 */
export function getTitle(slug: string): string {
  return slug.replaceAll("-", " ");
}

/**
 * Whether a slug is usable as one path segment.
 * @param slug - The slug.
 * @returns False for separators, parent references, hidden or empty names, and over-long ones.
 */
export function isSafeSlug(slug: string): boolean {
  if (slug === "" || slug === "." || slug === "..") {
    return false;
  }
  if (slug.includes("/") || slug.includes("\\")) {
    return false;
  }
  if (slug.startsWith(".")) {
    return false;
  }

  // Filesystems cap one path component at typically 255 bytes; 252 leaves exactly room for the .md
  // extension.
  return Buffer.byteLength(slug, "utf8") <= 252;
}
