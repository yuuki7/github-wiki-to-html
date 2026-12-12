// Page titles and slugs, the way gollum's page files do it: trimmed, spaces become hyphens,
// everything else passes through. The transform is lossy by design -- a literal hyphen is
// indistinguishable from a mapped space -- so titleForSlug turns every hyphen back into a space and
// no round trip is assumed.

/** A title's slug: spaces become hyphens, everything else passes (gollum's rule). */
/**
 * A title's slug, gollum's way: spaces to hyphens, the rest untouched.
 * @param title The page title.
 * @returns The slug.
 */
export const slugForTitle = (title: string): string => title.trim().replaceAll(" ", "-");

/** A slug's title: hyphens read as spaces (lossy by design). */
/**
 * A slug's title: hyphens read as spaces, lossy by design.
 * @param slug The page slug.
 * @returns The title.
 */
export const titleForSlug = (slug: string): string => slug.replaceAll("-", " ");

/** Whether a slug is usable as one path segment: no separators, not hidden, not too long. */
/**
 * Whether a slug is usable as one path segment.
 * @param slug The slug.
 * @returns False for separators, parent references, hidden or empty names, and over-long ones.
 */
export const isSafeSlug = (slug: string): boolean => {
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
};
