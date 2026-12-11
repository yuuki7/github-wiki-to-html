// Page titles and slugs, the way gollum's page files do it: spaces
// become hyphens, everything else passes through. The transform is
// lossy by design — a literal hyphen in a title is indistinguishable
// from the space-to-hyphen mapping — so titleForSlug collapses both
// to spaces and no round trip is assumed.

export const slugForTitle = (title: string): string => title.trim().replaceAll(" ", "-");

export const titleForSlug = (slug: string): string => slug.replaceAll("-", " ");

// Whether a slug is usable as a generated page's or redirect's path segment:
// no separators or parent references, never hidden or empty, short enough for
// a filesystem name. It may still be a title; it just cannot escape or collide.
export const isSafeSlug = (slug: string): boolean => {
  if (slug === "" || slug === "." || slug === "..") {
    return false;
  }
  if (slug.includes("/") || slug.includes("\\")) {
    return false;
  }
  if (slug.startsWith(".")) {
    // Dotfiles are never wiki pages.
    return false;
  }
  // Filesystems cap one path component (typically at 255 bytes);
  // this leaves room for the .md extension on top of the slug.
  return Buffer.byteLength(slug, "utf8") <= 252;
};
