// The GitHub Wiki to Markdown CLI (`pnpm exec nx convert github-wiki-to-md`,
// from the repository root): reads the test wiki, data/site.json and
// data/md-translations, writes data/md, and rewrites the wiki's META.md and
// .cache/head as side effects.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { Wiki } from "@wikinder/github-wiki";
import { z } from "zod";
import { writeMarkdownTree } from "../lib/wiki/write.ts";

// Every page is exported: the module already keeps the special pages out of
// the article list (and META.md, when it reads it), and the CLI excludes
// nothing more. Utility pages are just kept off the home page's list.
const UNLISTED_PAGES = new Set(["Wikinder", "Wikinder-Japan"]);
// Utility pages are special: not articles, still exported.
const USER_SPECIAL_PAGES = new Set(["README", "LICENSE"]);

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
  unlistedPages: UNLISTED_PAGES,
  userSpecialPages: USER_SPECIAL_PAGES,
  // META.md is this project's extension: the CLI is what opts into it.
  metaFile: path.join(paths.wiki, "META.md"),
  ignoreMeta: values["ignore-meta"],
  prevHead,
  siteLanguage: site.language,
  // No detector yet (an LLM-backed one is the plan): a page without a META
  // row falls back to the site's language.
  defaultLanguage: site.language,
});

writeMarkdownTree(paths.markdown, wiki.toMarkdown());
wiki.writeMeta();

fs.mkdirSync(path.dirname(paths.cache), { recursive: true });
fs.writeFileSync(paths.cache, `${wiki.head}\n`);
