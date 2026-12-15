// The GitHub Wiki to Markdown CLI (`pnpm exec nx convert github-wiki-to-md`,
// from the repository root): reads the test wiki and data/site.json,
// writes data/md, and rewrites the wiki's META.md and .cache/head as
// side effects. It never reads the translations.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { Wiki } from "@wikinder/github-wiki";
import { z } from "zod";
import { writeMarkdownTree } from "../lib/write.ts";

// data/site.json as this CLI reads it: only the language keys, checked so a
// wrong value fails the build instead of producing a wrong site (the site
// validates the whole file on its own).
const siteSchema = z.object({
  language: z.string().min(1),
  languages: z.array(z.string().min(1)).min(1),
});

interface SiteMetadata {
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
const readSite = (sitePath: string): SiteMetadata => {
  // Required, not defaulted: a missing file would silently produce a wrong site.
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

// The placeholder language detector: writing systems only. It is ad hoc
// and cannot be the final form for some two hundred languages, so it is
// kept out of the module and supplied here, provisionally, until a real
// detector replaces it. The module takes any detector the caller gives.
const languageDetector = (text: string): string => {
  if (/[\u3040-\u30ff]/u.test(text)) {
    return "ja";
  }
  if (/[\uac00-\ud7af]/u.test(text)) {
    return "ko";
  }
  if (/[\u0600-\u06ff]/u.test(text)) {
    return "ar";
  }
  if (/[\u4e00-\u9fff]/u.test(text)) {
    return "zh";
  }
  return "en";
};

const root = process.cwd();
const paths = {
  wiki: path.join(root, "github-wiki-to-md", "test", "fixtures", "test-wiki"),
  markdown: path.join(root, "data", "md"),
  site: path.join(root, "data", "site.json"),
  cache: path.join(root, ".cache", "head"),
};

const { values } = parseArgs({
  options: {
    "ignore-meta": {
      type: "boolean",
      default: false,
      description: "Ignore committed META.md and derive metadata from git history",
    },
  },
});

const site = readSite(paths.site);

// The previous wiki HEAD, for the incremental META.md sync: only a 40-hex
// commit id counts; anything else means a full sync.
const prevHead = ((): string | null => {
  if (!fs.existsSync(paths.cache)) {
    return null;
  }
  const candidate = fs.readFileSync(paths.cache, "utf8").trim();
  return /^[0-9a-f]{40}$/u.test(candidate) ? candidate : null;
})();

const wiki = await Wiki.open(paths.wiki, {
  // META.md is this project's extension: the CLI is what opts into it.
  metaFile: path.join(paths.wiki, "META.md"),
  ignoreMeta: values["ignore-meta"],
  prevHead,
  siteLanguage: site.language,
  languageDetector,
});

// Every page is exported: the module already keeps the special pages (and
// META.md, when it reads it) out of the article list. What the site shows is
// the META label's business, not the CLI's.
writeMarkdownTree(paths.markdown, wiki.toMarkdown());
wiki.writeMeta();

fs.mkdirSync(path.dirname(paths.cache), { recursive: true });
fs.writeFileSync(paths.cache, `${wiki.head}\n`);
