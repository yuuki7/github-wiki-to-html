/**
 * data/site.json as the wiki-to-GFM CLI reads it: only the language keys, checked so a wrong value fails
 * the build instead of producing a wrong site. The site validates the whole file on its own.
 * @packageDocumentation
 */

import fs from "node:fs";
import { z } from "zod";

const siteSchema = z.object({
  language: z.string().min(1),
  languages: z.array(z.string().min(1)).min(1),
});

interface ConverterSite {
  /** The site's default language. */
  language: string;

  /** Every language the site publishes. */
  languages: string[];
}

/**
 * Reads and validates data/site.json.
 * @param sitePath - The file's path.
 * @returns The language and the supported languages.
 */
export const readSite = (sitePath: string): ConverterSite => {
  // Required, not defaulted: a missing file would silently produce a
  // wrong site.
  if (!fs.existsSync(sitePath)) {
    throw new Error(`site metadata not found: ${sitePath}`);
  }

  // Parsed as unknown: the schema below, not a cast, decides the shape.
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(sitePath, "utf8"));
  } catch (error) {
    throw new Error(`site metadata is not valid JSON: ${(error as Error).message}`);
  }
  const parsed = siteSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "site"}: ${issue.message}`)
      .join("; ");
    throw new Error(`site metadata: ${issues}`);
  }

  // The cross-field rules the object schema cannot state.
  const { language, languages } = parsed.data;
  if (new Set(languages).size !== languages.length) {
    throw new Error("site metadata: 'languages' contains a duplicate language");
  }
  if (!languages.includes(language)) {
    throw new Error(
      `site metadata: 'languages' does not include the site language ${JSON.stringify(language)}`,
    );
  }
  return { language, languages };
};
