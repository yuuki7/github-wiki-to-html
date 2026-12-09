import fs from "node:fs";
import path from "node:path";
import { parse } from "parse5";

// The browser tests run against the built site, and an
// incomplete build — the tracked samples without the rest,
// a build that stopped halfway — otherwise shows up as a
// page whose scripts never arrive: every test then waits
// out its full timeout on a page that can never hydrate.
// This setup reads every built page, takes every script
// and stylesheet it names, and fails at once, naming what
// is missing and the command that makes it, when any of
// them is not on disk. Every page, not only the home page:
// a build can be whole at the home page and broken at any
// other, and the tests that open that page are the ones
// that would pay for it.

const outDir = path.join(import.meta.dirname, "..", "..", "out");

const htmlFiles = function* htmlFiles(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* htmlFiles(full);
    } else if (entry.name.endsWith(".html")) {
      yield full;
    }
  }
};

const referencedFiles = function* referencedFiles(node: unknown): Generator<string> {
  if (typeof node !== "object" || node === null) {
    return;
  }
  const element = node as {
    tagName?: string;
    attrs?: { name: string; value: string }[];
    childNodes?: unknown[];
  };
  if (element.tagName === "script" || element.tagName === "link") {
    for (const attr of element.attrs ?? []) {
      if ((attr.name === "src" || attr.name === "href") && attr.value.startsWith("/")) {
        yield attr.value;
      }
    }
  }
  for (const child of element.childNodes ?? []) {
    yield* referencedFiles(child);
  }
};

export default function globalSetup(): void {
  const indexPath = path.join(outDir, "index.html");
  if (!fs.existsSync(indexPath)) {
    throw new Error(
      "md-to-html/out/index.html does not exist: the site has not been " +
        "built. Run `bundle exec rake build` first, then the browser tests.",
    );
  }
  // A static host percent-decodes a request path once before
  // matching a file, so a referenced name is decoded before
  // it is looked for on disk — the chunk files carry their
  // brackets literally, the references carry them escaped.
  // Missing files are counted once each, however many pages
  // name them: the shared chunks are named by every page, and
  // a message that repeats one file hundreds of times names
  // nothing. The count and one naming page stand for the rest.
  const missing = new Map<string, { pages: number; firstPage: string }>();
  for (const pagePath of htmlFiles(outDir)) {
    const page = path.relative(outDir, pagePath);
    const document = parse(fs.readFileSync(pagePath, "utf8"));
    for (const file of referencedFiles(document)) {
      let decoded = file;
      try {
        decoded = decodeURIComponent(file);
      } catch {
        // An undecodable name is missing as it stands.
      }
      if (!fs.existsSync(path.join(outDir, decoded))) {
        const entry = missing.get(file) ?? { pages: 0, firstPage: page };
        entry.pages += 1;
        missing.set(file, entry);
      }
    }
  }
  if (missing.size > 0) {
    const list = [...missing].map(
      ([file, { pages, firstPage }]) =>
        `${file} (named by ${pages} ${pages === 1 ? "page" : "pages"}, e.g. ${firstPage})`,
    );
    throw new Error(
      "the built site in md-to-html/out is incomplete: " +
        `${list.join(", ")} ${list.length === 1 ? "is" : "are"} ` +
        "not on disk. Run `bundle exec rake build` first, " +
        "then the browser tests.",
    );
  }
}
