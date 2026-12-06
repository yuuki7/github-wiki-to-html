import fs from "node:fs";
import path from "node:path";
import { parse } from "parse5";

// The browser tests run against the built site, and an
// incomplete build — the tracked samples without the rest,
// a build that stopped halfway — otherwise shows up as a
// page whose scripts never arrive: every test then waits
// out its full timeout on a page that can never hydrate.
// This setup reads the built home page, takes every script
// and stylesheet it names, and fails at once, naming what
// is missing and the command that makes it, when any of
// them is not on disk.

const outDir = path.join(import.meta.dirname, "..", "..", "out");

function* referencedFiles(node: unknown): Generator<string> {
  if (typeof node !== "object" || node === null) return;
  const element = node as {
    tagName?: string;
    attrs?: { name: string; value: string }[];
    childNodes?: unknown[];
  };
  if (element.tagName === "script" || element.tagName === "link") {
    for (const attr of element.attrs ?? []) {
      if (
        (attr.name === "src" || attr.name === "href") &&
        attr.value.startsWith("/")
      ) {
        yield attr.value;
      }
    }
  }
  for (const child of element.childNodes ?? []) {
    yield* referencedFiles(child);
  }
}

export default function globalSetup(): void {
  const indexPath = path.join(outDir, "index.html");
  if (!fs.existsSync(indexPath)) {
    throw new Error(
      "md-to-html/out/index.html does not exist: the site has not been " +
        "built. Run `bundle exec rake build` first, then the browser tests.",
    );
  }
  const document = parse(fs.readFileSync(indexPath, "utf8"));
  // A static host percent-decodes a request path once before
  // matching a file, so a referenced name is decoded before
  // it is looked for on disk — the chunk files carry their
  // brackets literally, the references carry them escaped.
  const missing = [...referencedFiles(document)].filter((file) => {
    let decoded = file;
    try {
      decoded = decodeURIComponent(file);
    } catch {
      // An undecodable name is missing as it stands.
    }
    return !fs.existsSync(path.join(outDir, decoded));
  });
  if (missing.length > 0) {
    throw new Error(
      "the built site in md-to-html/out is incomplete: " +
        `${missing.join(", ")} ${missing.length === 1 ? "is" : "are"} ` +
        "named by out/index.html but not on disk. Run " +
        "`bundle exec rake build` first, then the browser tests.",
    );
  }
}
