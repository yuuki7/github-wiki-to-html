import fs from "node:fs";
import path from "node:path";
import { parse } from "parse5";
import { htmlFiles } from "./out-files.ts";

// An incomplete build otherwise surfaces as per-test timeouts. Every
// built page's script/link references (absolute paths) are checked on
// disk up front, and missing files fail at once, named.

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
  // Names are percent-decoded once before the disk lookup, as a static
  // host does. Each missing name is reported once, with a reference
  // count and one naming page.
  const missing = new Map<string, { pages: number; firstPage: string }>();
  for (const pagePath of htmlFiles(outDir)) {
    const page = path.relative(outDir, pagePath);
    const document = parse(fs.readFileSync(pagePath, "utf8"));
    for (const file of referencedFiles(document)) {
      let decoded = file;
      try {
        decoded = decodeURIComponent(file);
      } catch {
        // Undecodable: look the name up as written.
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
