import { z } from "zod";

// The front matter of one content file, as github-wiki-to-md
// writes it, by the kind of page it is. The schema is the one
// source of truth for the shapes: the types the rest of the site
// uses are inferred from it, so a field cannot be documented here
// and forgotten there. A file is validated by parsePageData
// below; the types are exported for everything that handles a
// parsed entry.

const requiredText = z.string().min(1);

// A date as the front matter carries it. Dates take one form in
// this project — ISO 8601, UTC, second precision — and the schema
// accepts nothing else: a string in any other form, and a YAML
// date with fractional seconds, fail the build, naming the file,
// instead of being rewritten into form or crashing a presenter
// later. A YAML date arrives as a Date and is written in the same
// form, as a Temporal Instant at second precision. The
// fractional-second check comes first: the Instant's string form
// would silently truncate them.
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

const articleSchema = z
  .object({
    kind: z.literal("article"),
    title: requiredText,
    slug: requiredText,
    author: requiredText,
    creation_date: dateLike,
    modified_date: dateLike,
    language: requiredText,
    original_language: requiredText.optional(),
    translation: z.boolean().default(false).optional(),
    listed: z.boolean().default(true).optional(),
  })
  .strict();

const redirectSchema = z
  .object({
    kind: z.literal("redirect"),
    title: requiredText,
    slug: requiredText,
    target_slug: requiredText,
    // The language the target's body had under this old name,
    // recorded on the name's META.md row by github-wiki-to-md.
    language: z.string(),
  })
  .strict();

const specialSchema = z
  .object({
    kind: z.literal("special"),
    title: requiredText,
    slug: requiredText,
    // The key is omitted by github-wiki-to-md when the site has
    // no language; missingVersions treats such a page the same way.
    language: requiredText.optional(),
  })
  .strict();

const pageSchema = z.discriminatedUnion("kind", [articleSchema, redirectSchema, specialSchema]);

export type ArticleData = z.infer<typeof articleSchema>;
export type PageData = z.infer<typeof pageSchema>;

export const parsePageData = (data: unknown, filePath: string): PageData => {
  const parsed = pageSchema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "front matter"}: ${issue.message}`)
      .join("; ");
    throw new Error(`${filePath}: invalid front matter: ${issues}`);
  }
  return parsed.data;
};
