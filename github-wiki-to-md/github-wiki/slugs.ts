// Page titles and slugs, the way gollum's page files do it: trimmed, spaces become hyphens,
// everything else passes through. The transform is lossy by design -- a literal hyphen is
// indistinguishable from a mapped space -- so titleForSlug turns every hyphen back into a space and
// no round trip is assumed.

export const slugForTitle = (title: string): string => title.trim().replaceAll(" ", "-");

export const titleForSlug = (slug: string): string => slug.replaceAll("-", " ");

// Whether a slug is usable as a generated page's or redirect's path segment: no separators or
// parent references, never hidden or empty, short enough for a filesystem name. It may still be a
// title; it just cannot escape the output tree.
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
