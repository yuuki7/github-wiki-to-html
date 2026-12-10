// Page titles and slugs, the way gollum's page files do it: spaces
// become hyphens, everything else passes through. The transform is
// lossy by design — a literal hyphen in a title is indistinguishable
// from the space-to-hyphen mapping — so titleForSlug collapses both
// to spaces and no round trip is assumed.

export const slugForTitle = (title: string): string => title.trim().replaceAll(" ", "-");

export const titleForSlug = (slug: string): string => slug.replaceAll("-", " ");

// Whether a slug is usable as the path segment of a generated page
// or redirect: no separators, no parent references, never hidden or
// empty, and short enough for a filesystem's name length limit.
// Such names can still appear as titles; they just may not escape
// the output directory or collapse onto site routes.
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
