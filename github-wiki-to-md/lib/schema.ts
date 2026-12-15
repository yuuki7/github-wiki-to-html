/**
 * The front matter of one content file, as the GFM export writes it, by page type. The one source of
 * truth for the shapes: the site's types are inferred from it, so a field cannot exist here and be
 * forgotten there.
 * @packageDocumentation
 */

import { z } from "zod";

const requiredText = z.string().min(1);

/**
 * A META.md label as the front matter carries it: one alphanumeric/
 * underscore word. Editors attach labels freely; only unlisted and
 * unpublished mean anything to the site.
 */
const labelSchema = z.string().regex(/^[A-Za-z0-9_]+$/u);

/**
 * A date as the front matter carries it: ISO 8601, UTC, second precision, nothing else. A YAML date
 * with fractional seconds is rejected before the transform, which would truncate the fraction;
 * parsePageData names the file.
 */
const dateLike = z
  .union([z.iso.datetime({ offset: false, precision: 0 }), z.date()])

  // The fractional-second complaint is made outside the union:
  // a union reports its members' failures as one generic issue, so
  // a message added inside a member would never reach the reader.
  .superRefine((value, context) => {
    if (value instanceof Date && value.getUTCMilliseconds() !== 0) {
      context.addIssue({
        code: "custom",
        message: "a date with fractional seconds has no canonical form",
      });
    }
  })
  .transform((value) =>
    value instanceof Date ? value.toTemporalInstant().toString({ smallestUnit: "second" }) : value,
  );

/** The front matter of one article. */
export const articleSchema = z
  .object({
    type: z.literal("article"),
    title: requiredText,
    slug: requiredText,
    author: requiredText,
    creation_date: dateLike,
    modified_date: dateLike,

    // Omitted when no language is known for the page; the reader counts
    // the absence as the site's language.
    language: requiredText.optional(),
    original_language: requiredText.optional(),
    translation: z.boolean().default(false).optional(),
    listed: z.boolean().default(true).optional(),
    label: labelSchema.optional(),
  })
  .strict();

/** The front matter of one redirect. */
export const redirectSchema = z
  .object({
    type: z.literal("redirect"),
    title: requiredText,
    slug: requiredText,
    target_slug: requiredText,

    // The language the page had under this old name, from its META.md row; empty when it is the
    // target's language.
    language: z.string(),
    label: labelSchema.optional(),
  })
  .strict();

/** The front matter of one special page. */
export const specialSchema = z
  .object({
    type: z.literal("special"),
    title: requiredText,
    slug: requiredText,

    // Omitted when the GFM export has no site language; a languageless special counts as no
    // language's original.
    language: requiredText.optional(),
    label: labelSchema.optional(),
  })
  .strict();

/** The front matter of one content file, by page type. */
export const pageSchema = z.discriminatedUnion("type", [
  articleSchema,
  redirectSchema,
  specialSchema,
]);

/** One article's front matter, as parsed. */
export type WikiArticleData = z.infer<typeof articleSchema>;

/** One content file's front matter, by page type. */
export type WikiPageData = z.infer<typeof pageSchema>;

/**
 * Validates one content file's front matter.
 * @param data - The raw front matter.
 * @param filePath - Named in the error.
 * @returns The parsed data, with defaults filled.
 */
export function parsePageData(data: unknown, filePath: string): WikiPageData {
  const parsed = pageSchema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "front matter"}: ${issue.message}`)
      .join("; ");
    throw new Error(`${filePath}: invalid front matter: ${issues}`);
  }
  return parsed.data;
}
