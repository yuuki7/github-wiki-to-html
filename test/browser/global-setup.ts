import fs from "node:fs";
import path from "node:path";
import { parse } from "parse5";
import { htmlFiles } from "./out-files.ts";

// An incomplete build otherwise shows up as pages whose scripts never arrive and
// every test waiting out its timeout. So every built page is read -- whole at the
// home page is not whole everywhere -- and missing files fail at once, named.

const outDir = path.join(import.meta.dirname, "..", "..", "out");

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
      "out/index.html does not exist: the site has not been " +
        "built. Run `pnpm exec nx build` first, then the browser tests.",
    );
  }
  // A static host percent-decodes a request once before matching a file, so a
  // name is decoded before the disk lookup. Missing files are counted once
  // each, however many pages name them, with one naming page.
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
      "the built site in out/ is incomplete: " +
        `${list.join(", ")} ${list.length === 1 ? "is" : "are"} ` +
        "not on disk. Run `pnpm exec nx build` first, " +
        "then the browser tests.",
    );
  }
}
