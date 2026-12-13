// The GitHub Wiki to Markdown CLI (`pnpm exec nx build-convert`, from the
// repository root): reads the test wiki, data/site.json and data/md-translations,
// writes data/md, and rewrites the wiki's META.md and .cache/head as side effects.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { Wiki } from "@wikinder/github-wiki";
import { readSite } from "../lib/site.ts";
import { writeMarkdownTree } from "../lib/wiki/write.ts";

// Pages the CLI never emits as articles (Home and _Footer still emit as
// special pages), and pages kept out of the home page's article list.
const UNGENERATED_PAGES = new Set(["Home", "README", "LICENSE", "META", "_Footer"]);
const UNLISTED_PAGES = new Set(["Wikinder", "Wikinder-Japan"]);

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
  ungeneratedPages: UNGENERATED_PAGES,
  unlistedPages: UNLISTED_PAGES,
  ignoreMeta: values["ignore-meta"],
  prevHead,
  siteLanguage: site.language,
  supportedLanguages: site.languages,
});

writeMarkdownTree(paths.markdown, wiki.toMarkdown());
wiki.writeMeta();

fs.mkdirSync(path.dirname(paths.cache), { recursive: true });
fs.writeFileSync(paths.cache, `${wiki.head}\n`);
