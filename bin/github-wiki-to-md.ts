import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { readSite } from "../lib/converter/site.ts";
import { Wiki } from "../lib/converter/wiki.ts";

// The converter CLI, run from the repository root:
//
//   node bin/github-wiki-to-md.ts [--ignore-meta]
//
// It reads data/wiki (the wiki repository), data/site.json and
// data/translations, and writes data/md. The wiki's META.md and
// .cache/head are written back as a side effect.

const root = process.cwd();
const paths = {
  wiki: path.join(root, "data", "wiki"),
  markdown: path.join(root, "data", "md"),
  site: path.join(root, "data", "site.json"),
  translations: path.join(root, "data", "translations"),
  cache: path.join(root, ".cache", "head"),
};

// Pages not generated.
const ungeneratedPages = new Set(["Home", "README", "LICENSE", "META", "_Footer"]);
// Pages not listed on the home page.
const unlistedPages = new Set(["Wikinder", "Wikinder-Japan"]);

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

// The previous wiki HEAD, for the incremental META.md sync: only a
// well-formed commit id counts; anything else means a full sync.
const prevHead = ((): string | null => {
  if (!fs.existsSync(paths.cache)) {
    return null;
  }
  const candidate = fs.readFileSync(paths.cache, "utf8").trim();
  return /^[0-9a-f]{40}$/u.test(candidate) ? candidate : null;
})();

const wiki = await Wiki.open(paths.wiki, {
  ungeneratedPages,
  unlistedPages,
  ignoreMeta: values["ignore-meta"],
  prevHead,
  siteLanguage: site.language,
  supportedLanguages: site.languages,
  translationsDir: paths.translations,
});

wiki.build(paths.markdown);

// Record the wiki's current HEAD; the next build reads it back as
// prevHead.
fs.mkdirSync(path.dirname(paths.cache), { recursive: true });
fs.writeFileSync(paths.cache, `${wiki.head}\n`);
