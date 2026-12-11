import fs from "node:fs";
import path from "node:path";
import { stringify as stringifyYaml } from "yaml";
import { type CommitBounds, History, commitIsoTime } from "./history.ts";
import { detectLanguage, normalizeLanguage } from "./language.ts";
import { type MetaHost, type MetaRow, syncMeta, writeMeta } from "./meta.ts";
import { isSafeSlug, slugForTitle, titleForSlug } from "./slugs.ts";
import {
  type LinkIndex,
  type LinkRoutes,
  buildLinkIndex,
  imageFileExtensions,
  render,
} from "./tags.ts";

class WikiError extends Error {}

const imageAssetExtensions = new Set(imageFileExtensions.map((extension) => `.${extension}`));

export interface WikiOptions {
  ungeneratedPages?: ReadonlySet<string>;
  unlistedPages?: ReadonlySet<string>;
  ignoreMeta?: boolean;
  prevHead?: string | null;
  siteLanguage?: string | null;
  supportedLanguages?: readonly string[];
  translationsDir?: string | null;
}

interface OriginalPage {
  page: string;
  language: string;
}

interface TranslationRecord {
  slug: string;
  language: string;
  title: string | null;
  body: string;
  special: boolean;
}

const basenameSlug = (page: string): string => path.basename(page, ".md");

const defaultUngenerated = new Set(["Home", "README", "LICENSE", "META", "_Footer"]);

// The wiki converter: a wiki repository in, a Markdown tree with front
// matter out -- articles, translations, specials, redirects and image
// assets. Building also rewrites the wiki's META.md.
export class Wiki implements MetaHost {
  readonly #history: History;
  readonly #ungeneratedPages: ReadonlySet<string>;
  readonly #unlistedPages: ReadonlySet<string>;
  readonly #ignoreMeta: boolean;
  readonly #prevHead: string | null;
  readonly #siteLanguage: string | null;
  readonly supportedLanguages: readonly string[];
  readonly ungeneratedPages: ReadonlySet<string>;
  readonly #translationsDir: string | null;
  readonly #metaPath: string;
  #metaRows: Map<string, MetaRow> | null = null;
  #linkIndex: LinkIndex | null = null;

  private constructor(
    repoPath: string,
    history: History,
    options: WikiOptions,
    supportedLanguages: string[],
    siteLanguage: string | null,
  ) {
    this.#history = history;
    this.#ungeneratedPages = new Set(options.ungeneratedPages ?? defaultUngenerated);
    this.ungeneratedPages = this.#ungeneratedPages;
    this.#unlistedPages = new Set(options.unlistedPages ?? []);
    this.#ignoreMeta = options.ignoreMeta === true;
    this.#prevHead = options.prevHead ?? null;
    this.#siteLanguage = siteLanguage;
    this.supportedLanguages = supportedLanguages;
    this.#translationsDir = options.translationsDir ? path.resolve(options.translationsDir) : null;
    this.#metaPath = path.join(repoPath, "META.md");
  }

  static async open(repoPath: string, options: WikiOptions = {}): Promise<Wiki> {
    const resolved = path.resolve(repoPath);
    const history = await History.open(resolved);
    const supported = (options.supportedLanguages ?? []).map((code) => {
      const normalized = normalizeLanguage(code, null, options.supportedLanguages);
      if (normalized === null) {
        throw new WikiError(
          `supported languages entry ${JSON.stringify(code)} does not name a language`,
        );
      }
      return normalized;
    });
    let siteLanguage: string | null = null;
    if (options.siteLanguage) {
      siteLanguage = normalizeLanguage(options.siteLanguage, null, supported);
      if (siteLanguage === null) {
        throw new WikiError(
          `site language ${JSON.stringify(options.siteLanguage)} does not name a language`,
        );
      }
      if (supported.length > 0 && !supported.includes(siteLanguage)) {
        throw new WikiError(
          `site language ${JSON.stringify(siteLanguage)} is not a supported language`,
        );
      }
    }
    return new Wiki(resolved, history, options, [...new Set(supported)], siteLanguage);
  }

  get head(): string {
    return this.#history.headId();
  }

  renameHistoryFor(page: string): string[] {
    return this.#history.renameHistoryFor(page);
  }

  commitBoundsFor(page: string): CommitBounds {
    return this.#history.commitBoundsFor(page);
  }

  textFor(name: string): string {
    return this.#history.textFor(name);
  }

  changedPaths(fromRef: string | null): string[] | null {
    return this.#history.changedPaths(fromRef);
  }

  // Builds the whole tree: outputs are computed in memory first, then written via temp files
  // renamed into place, so a crash mixes old and new files but never tears one. Stale generated
  // files are removed, and META.md is written back last.
  build(targetDir: string): void {
    const outputs = this.computeOutputs();
    verifyConfined(targetDir, outputs);
    fs.mkdirSync(targetDir, { recursive: true });
    for (const [relative, content] of outputs) {
      const destination = path.join(targetDir, relative);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      const temp = `${destination}.tmp.${process.pid}`;
      try {
        fs.writeFileSync(temp, content);
        fs.renameSync(temp, destination);
      } finally {
        if (fs.existsSync(temp)) {
          fs.rmSync(temp);
        }
      }
    }
    cleanupStaleFiles(targetDir, outputs);
    if (this.#metaRows) {
      writeMeta(this.#metaPath, this.#metaRows);
    }
  }

  computeOutputs(): Map<string, string> {
    const outputs = new Map<string, string>();
    const pages = this.collectPages();
    const meta = syncMeta(this, pages, this.#metaPath, {
      ignoreMeta: this.#ignoreMeta,
      prevHead: this.#prevHead,
    });
    this.#metaRows = meta;

    const originals = this.originalRecords(pages, meta);
    const translations = this.loadTranslations(originals);
    const versions = versionMap(originals, translations);
    const languages = activeLanguages(versions, translations, this.#siteLanguage);
    this.verifyNoLanguageCollisions(originals, meta, languages);
    this.verifyTranslationCompleteness(versions, translations);
    const routes = routesByLanguage(languages, versions, meta, this.supportedLanguages);

    for (const [slug, original] of originals) {
      const frontMatter = this.articleFrontMatter(original.page, meta);
      const body = this.renderPage(original.page, routes.get(original.language));
      outputs.set(`${original.language}/${slug}.md`, `${frontMatter}---\n\n${body}`);
    }

    for (const record of translations) {
      outputs.set(
        `${record.language}/${record.slug}.md`,
        record.special
          ? this.translatedSpecialOutput(record, routes.get(record.language))
          : this.translatedOutput(
              record,
              originals.get(record.slug),
              meta,
              routes.get(record.language),
            ),
      );
    }

    for (const name of ["Home", "_Footer"]) {
      const fileName = `${name}.md`;
      if (!this.#history.treeEntry(fileName)) {
        continue;
      }
      const language = this.#siteLanguage;
      const key = language ? `${language}/${fileName}` : fileName;
      outputs.set(
        key,
        this.specialOutput(name, fileName, language ? routes.get(language) : undefined),
      );
    }

    for (const [relative, content] of this.redirectOutputs(meta)) {
      outputs.set(relative, content);
    }

    // Image assets are language-neutral, but pages reference them by relative name, so every
    // emitted language directory gets its own copy, carried as text like every other output.
    for (const entry of this.rootEntries()) {
      if (!imageAssetExtensions.has(path.extname(entry.name()).toLowerCase())) {
        continue;
      }
      const object = this.#history.entryObject(entry);
      if (object.type() !== "Blob") {
        continue;
      }
      const content = Buffer.from(object.peelToBlob().content()).toString("utf8");
      for (const language of languages) {
        outputs.set(`${language}/${entry.name()}`, content);
      }
    }

    return outputs;
  }

  // Root entries that can be pages or assets: subtrees are unsupported and ignored, dotfiles are
  // never wiki pages or assets.
  rootEntries() {
    const tree = this.#history.headTree();
    const entries = [];
    for (const entry of drainIter(tree.iter())) {
      if (entry.type() === "Tree" || entry.name().startsWith(".")) {
        continue;
      }
      entries.push(entry);
    }
    return entries;
  }

  // The pages this build generates, sorted: root Markdown pages that are not ungenerated. An unsafe
  // slug is silently not a page.
  collectPages(): string[] {
    return this.rootEntries()
      .map((entry) => entry.name())
      .filter((name) => name.endsWith(".md"))
      .filter((name) => isSafeSlug(basenameSlug(name)))
      .filter((name) => !this.#ungeneratedPages.has(basenameSlug(name)))
      .sort();
  }

  // The wiki's link index for canonicalizing wikilink targets: every root .md name, generated or
  // not, and every root image asset. Other files are not indexed.
  linkIndex(): LinkIndex {
    this.#linkIndex ??= buildLinkIndex(
      this.rootEntries()
        .map((entry) => entry.name())
        .filter((name) => name.endsWith(".md"))
        .map(basenameSlug),
      this.rootEntries()
        .map((entry) => entry.name())
        .filter((name) => imageAssetExtensions.has(path.extname(name).toLowerCase())),
    );
    return this.#linkIndex;
  }

  originalRecords(
    pages: readonly string[],
    meta: ReadonlyMap<string, MetaRow>,
  ): Map<string, OriginalPage> {
    const records = new Map<string, OriginalPage>();
    for (const page of pages) {
      records.set(basenameSlug(page), { page, language: this.pageLanguage(page, meta) });
    }
    return records;
  }

  // The effective language of an original page: the META row's language when it names one, a
  // detection result otherwise, always normalized (Chinese gains its script variant from the body),
  // falling back to English.
  pageLanguage(page: string, meta: ReadonlyMap<string, MetaRow>): string {
    const slug = basenameSlug(page);
    const text = this.textFor(page);
    const raw = meta.get(slug)?.language || detectLanguage(text);
    const normalized = raw.toLowerCase().startsWith("zh")
      ? normalizeLanguage(raw, text, this.supportedLanguages)
      : normalizeLanguage(raw, null, this.supportedLanguages);
    return normalized ?? "en";
  }

  loadTranslations(originals: ReadonlyMap<string, OriginalPage>): TranslationRecord[] {
    const base = this.#translationsDir;
    if (base === null) {
      return [];
    }
    if (!fs.statSync(base, { throwIfNoEntry: false })?.isDirectory()) {
      throw new WikiError(`translations directory not found: ${base}`);
    }
    const records: TranslationRecord[] = [];
    for (const entry of fs.readdirSync(base).sort()) {
      const dir = path.join(base, entry);
      if (!fs.statSync(dir).isDirectory()) {
        continue;
      }
      const language = normalizeLanguage(entry, null, this.supportedLanguages);
      if (language === null) {
        continue;
      }
      if (this.supportedLanguages.length > 0 && !this.supportedLanguages.includes(language)) {
        throw new WikiError(`translations: ${entry}/ names a language the site does not support`);
      }
      for (const name of fs.readdirSync(dir).sort()) {
        if (name.endsWith(".md")) {
          records.push(this.translationRecord(path.join(dir, name), language, originals));
        }
      }
    }
    return records;
  }

  translationRecord(
    file: string,
    language: string,
    originals: ReadonlyMap<string, OriginalPage>,
  ): TranslationRecord {
    // A file name read from disk may come back decomposed (NFD) on macOS, where the wiki's names
    // are composed (NFC); normalize before comparing.
    const slug = basenameSlug(file).normalize("NFC");
    if (!isSafeSlug(slug)) {
      throw new WikiError(`translations: ${language}/${slug}.md is not a safe page name`);
    }
    const special = slug === "Home" || slug === "_Footer";
    if (special) {
      if (language === this.#siteLanguage) {
        throw new WikiError(
          `translations: ${language}/${slug}.md restates a special page in its own language`,
        );
      }
    } else if (!originals.has(slug)) {
      throw new WikiError(`translations: ${language}/${slug}.md has no original page`);
    } else if (originals.get(slug)?.language === language) {
      throw new WikiError(
        `translations: ${language}/${slug}.md is in the same language as the original page`,
      );
    }
    const { title, body } = splitTranslationSource(fs.readFileSync(file, "utf8"));
    return { slug, language, title, body, special };
  }

  verifyNoLanguageCollisions(
    originals: ReadonlyMap<string, OriginalPage>,
    meta: ReadonlyMap<string, MetaRow>,
    languages: readonly string[],
  ): void {
    const codes = languages.map((code) => code.toLowerCase());
    for (const slug of originals.keys()) {
      if (codes.includes(slug.toLowerCase())) {
        throw new WikiError(`page slug ${JSON.stringify(slug)} collides with a language code`);
      }
    }
    for (const row of meta.values()) {
      if (row.redirectTo !== null && codes.includes(row.slug.toLowerCase())) {
        throw new WikiError(`alias slug ${JSON.stringify(row.slug)} collides with a language code`);
      }
    }
  }

  // The declared language set is a complete matrix: every article, and every existing special page
  // (its original counting as the site language's version), exists in every language in it. All
  // missing versions fail the build at once. No set declared, nothing required.
  verifyTranslationCompleteness(
    versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
    translations: readonly TranslationRecord[],
  ): void {
    if (this.supportedLanguages.length === 0) {
      return;
    }
    const missing: string[] = [];
    for (const [slug, byLanguage] of versions) {
      for (const language of this.supportedLanguages) {
        if (!byLanguage.has(language)) {
          missing.push(`${slug} (${language})`);
        }
      }
    }
    for (const name of ["Home", "_Footer"]) {
      if (!this.#history.treeEntry(`${name}.md`)) {
        continue;
      }
      const present = translations
        .filter((record) => record.special && record.slug === name)
        .map((record) => record.language);
      if (this.#siteLanguage) {
        present.push(this.#siteLanguage);
      }
      for (const language of this.supportedLanguages) {
        if (!present.includes(language)) {
          missing.push(`${name} (${language})`);
        }
      }
    }
    if (missing.length > 0) {
      throw new WikiError(`missing translations: ${missing.sort().join(", ")}`);
    }
  }

  renderPage(name: string, routes?: LinkRoutes): string {
    return render(this.textFor(name), { linkIndex: this.linkIndex(), routes });
  }

  articleFrontMatter(page: string, meta: ReadonlyMap<string, MetaRow>): string {
    const slug = basenameSlug(page);
    const { author, creationDate, modifiedDate } = this.authorAndDates(page, slug, meta.get(slug));
    const data: Record<string, string | boolean> = {
      kind: "article",
      title: titleForSlug(slug),
      slug,
      author,
      creation_date: creationDate,
      modified_date: modifiedDate,
      language: this.pageLanguage(page, meta),
    };
    if (this.#unlistedPages.has(slug)) {
      data.listed = false;
    }
    return frontMatterBlock(data);
  }

  // A page's author and dates: its META row when it has one, git history otherwise (author from the
  // latest commit). With neither, the build fails rather than inventing a placeholder.
  authorAndDates(
    page: string,
    slug: string,
    row: MetaRow | undefined,
  ): { author: string; creationDate: string; modifiedDate: string } {
    if (row) {
      return { author: row.author, creationDate: row.creationDate, modifiedDate: row.modifiedDate };
    }
    const bounds = this.commitBoundsFor(page);
    const first = bounds.earliest;
    const last = bounds.latest;
    if (!first || !last) {
      throw new WikiError(
        `page ${slug} has no META row and no git history; its author and dates cannot be determined`,
      );
    }
    return {
      author: last.author,
      creationDate: commitIsoTime(first.time),
      modifiedDate: commitIsoTime(last.time),
    };
  }

  specialOutput(name: string, fileName: string, routes?: LinkRoutes): string {
    const data: Record<string, string | boolean> = {
      kind: "special",
      title: titleForSlug(name),
      slug: name,
    };
    if (this.#siteLanguage) {
      data.language = this.#siteLanguage;
    }
    return `${frontMatterBlock(data)}---\n\n${this.renderPage(fileName, routes)}`;
  }

  translatedSpecialOutput(record: TranslationRecord, routes?: LinkRoutes): string {
    const data: Record<string, string | boolean> = {
      kind: "special",
      title: titleForSlug(record.slug),
      slug: record.slug,
      language: record.language,
    };
    return `${frontMatterBlock(data)}---\n\n${render(record.body, { linkIndex: this.linkIndex(), routes })}`;
  }

  translatedOutput(
    record: TranslationRecord,
    original: OriginalPage | undefined,
    meta: ReadonlyMap<string, MetaRow>,
    routes?: LinkRoutes,
  ): string {
    if (!original) {
      throw new WikiError(
        `translations: ${record.language}/${record.slug}.md has no original page`,
      );
    }
    const row = meta.get(record.slug);
    const { author, creationDate, modifiedDate } = this.authorAndDates(
      original.page,
      record.slug,
      row,
    );
    const data: Record<string, string | boolean> = {
      kind: "article",
      title: record.title ?? titleForSlug(record.slug),
      slug: record.slug,
      author,
      creation_date: creationDate,
      modified_date: modifiedDate,
      language: record.language,
      original_language: original.language,
      translation: true,
    };
    if (this.#unlistedPages.has(record.slug)) {
      data.listed = false;
    }
    const body = render(record.body, { linkIndex: this.linkIndex(), routes });
    return `${frontMatterBlock(data)}---\n\n${body}`;
  }

  // One redirect per redirect row, in the directory of the row's normalized language -- the
  // language the page had under that name, as recorded.
  redirectOutputs(meta: ReadonlyMap<string, MetaRow>): Map<string, string> {
    const outputs = new Map<string, string>();
    for (const row of meta.values()) {
      if (row.redirectTo === null) {
        continue;
      }
      const targetSlug = slugForTitle(row.redirectTo);
      const language =
        normalizeLanguage(row.language, null, this.supportedLanguages) ?? row.language;
      const data: Record<string, string | boolean> = {
        kind: "redirect",
        title: row.title,
        slug: row.slug,
        target_slug: targetSlug,
        language,
      };
      outputs.set(`${language}/${row.slug}.md`, `${frontMatterBlock(data)}---\n\n`);
    }
    return outputs;
  }
}

// es-git's iterators are Iterator objects without Symbol.iterator, so
// they cannot be spread or used in for...of; this drains one.
const drainIter = <T>(iterator: Iterator<T>): T[] => {
  const items: T[] = [];
  for (let next = iterator.next(); next.done !== true; next = iterator.next()) {
    items.push(next.value);
  }
  return items;
};

// Front matter as the site reads it: the opening --- line and the YAML; the caller closes it and
// leaves a blank line. lineWidth 0 keeps long values on one line; the two date values are quoted so
// they stay strings.
const frontMatterBlock = (data: Record<string, string | boolean>): string => {
  const yaml = stringifyYaml(data, { lineWidth: 0 }).replace(
    /^(creation_date|modified_date): (?!['"])(.+)$/gmu,
    (_line, key: string, value: string) => `${key}: '${value}'`,
  );
  return `---\n${yaml}`;
};

// Splits a translation file into its optional front matter title and its body. The front matter is
// the block between '---' lines at the very start; only its title line is read and the rest is
// discarded. Without a closing line, the whole file is body.
const splitTranslationSource = (source: string): { title: string | null; body: string } => {
  const content = source.replaceAll(/\r\n?/gu, "\n");
  if (!content.startsWith("---\n")) {
    return { title: null, body: content };
  }
  const lines = content
    .split("\n")
    .map((line, index, all) => (index === all.length - 1 ? line : `${line}\n`));
  let closing: number | null = null;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === "---\n") {
      closing = i;
      break;
    }
  }
  if (closing === null) {
    return { title: null, body: content };
  }
  const frontLines = lines.slice(1, closing);
  const body = lines
    .slice(closing + 1)
    .join("")
    .replace(/^\n/u, "");
  const titleLine = frontLines.find((line) => line.startsWith("title:"));
  return { title: titleLine ? translationTitle(titleLine) : null, body };
};

// Reads a front matter 'title:' line, removing one layer of matching quotes without unescaping.
const translationTitle = (line: string): string | null => {
  let value = line.slice("title:".length).trim();
  if (value === "") {
    return null;
  }
  const quoted =
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")));
  if (quoted) {
    value = value.slice(1, -1);
  }
  return value === "" ? null : value;
};

// Which languages each page exists in: slug -> language -> true when that version is a translation,
// false for the original. Special pages are not versions here.
const versionMap = (
  originals: ReadonlyMap<string, OriginalPage>,
  translations: readonly TranslationRecord[],
): Map<string, Map<string, boolean>> => {
  const versions = new Map<string, Map<string, boolean>>();
  for (const original of originals.values()) {
    const slug = basenameSlug(original.page);
    const byLanguage = versions.get(slug) ?? new Map();
    byLanguage.set(original.language, false);
    versions.set(slug, byLanguage);
  }
  for (const record of translations) {
    if (record.special) {
      continue;
    }
    const byLanguage = versions.get(record.slug) ?? new Map();
    byLanguage.set(record.language, true);
    versions.set(record.slug, byLanguage);
  }
  return versions;
};

// Every language with article, special or asset output: the originals' languages, the translations'
// languages, and the site language. Redirect-only languages are not counted.
const activeLanguages = (
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  translations: readonly TranslationRecord[],
  siteLanguage: string | null,
): string[] => {
  const languages = new Set<string>();
  for (const byLanguage of versions.values()) {
    for (const language of byLanguage.keys()) {
      languages.add(language);
    }
  }
  for (const record of translations) {
    languages.add(record.language);
  }
  if (siteLanguage) {
    languages.add(siteLanguage);
  }
  return [...languages].sort();
};

// For every emitted language, the routes its pages link with: slug -> the URL prefix a link to that
// slug must use from a page in this language. Redirect slugs route to their own language's
// directory.
const routesByLanguage = (
  languages: readonly string[],
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  meta: ReadonlyMap<string, MetaRow>,
  supportedLanguages: readonly string[],
): Map<string, LinkRoutes> => {
  const result = new Map<string, LinkRoutes>();
  for (const language of languages) {
    const routes = new Map<string, string>();
    for (const [slug, byLanguage] of versions) {
      routes.set(slug, routePrefix(slug, byLanguage, language, supportedLanguages));
    }
    for (const row of meta.values()) {
      if (row.redirectTo === null) {
        continue;
      }
      const ownLanguage = normalizeLanguage(row.language, null, supportedLanguages);
      routes.set(row.slug, ownLanguage === language ? "" : `/${language}`);
    }
    result.set(language, routes);
  }
  return result;
};

// The URL prefix of a page linked from this language: the language prefix for a translation, empty
// for the original. A declared language with no version throws -- completeness is checked before
// routes are built; an undeclared language links the original.
const routePrefix = (
  slug: string,
  byLanguage: ReadonlyMap<string, boolean>,
  language: string,
  supportedLanguages: readonly string[],
): string => {
  const isTranslation = byLanguage.get(language);
  if (isTranslation === undefined) {
    if (!supportedLanguages.includes(language)) {
      return "";
    }
    throw new WikiError(`no ${language} version of page ${slug} to route to`);
  }
  return isTranslation ? `/${language}` : "";
};

// Refuses empty or escaping output paths, checked lexically before any filesystem write; symlinks
// inside the tree are not followed or checked.
const verifyConfined = (targetDir: string, outputs: ReadonlyMap<string, string>): void => {
  const base = path.resolve(targetDir);
  for (const key of outputs.keys()) {
    if (key === "") {
      throw new WikiError("empty output path in outputs");
    }
    const expanded = path.resolve(base, key);
    if (!expanded.startsWith(`${base}${path.sep}`)) {
      throw new WikiError(`unsafe output path ${JSON.stringify(key)} escapes the output directory`);
    }
  }
};

// Removes files the build no longer produces: any .md, image or .tmp file under the output tree not
// in the output set, hand-placed or not. Other files stay; directories left empty are removed.
const cleanupStaleFiles = (targetDir: string, outputs: ReadonlyMap<string, string>): void => {
  const base = path.resolve(targetDir);
  const keep = new Set(outputs.keys());
  const stale = (relative: string): boolean =>
    /\.(?:md|png|jpe?g|gif|webp|svg)$/u.test(relative) || relative.includes(".tmp.");
  const walk = (dir: string): boolean => {
    let empty = true;
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        if (walk(full)) {
          fs.rmdirSync(full);
        } else {
          empty = false;
        }
        continue;
      }
      const relative = path.relative(base, full);
      if (stale(relative) && !keep.has(relative)) {
        fs.rmSync(full);
        continue;
      }
      empty = false;
    }
    return empty;
  };
  walk(base);
};
