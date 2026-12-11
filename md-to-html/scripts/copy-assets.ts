// Copies the content's non-Markdown files, flattened by name, into the built site's assets, where
// the Markdown pipeline's rewritten image references point. The same name with different contents
// anywhere under the content tree fails the build; identical copies collapse.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { walkFiles } from "../src/platform/files.ts";

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const mdDir = path.join(rootDir, "..", "data", "md");
const assetsDir = path.join(rootDir, "out", "assets");

const byName = new Map<string, { hash: string; from: string; bytes: Buffer }>();
for (const full of walkFiles(mdDir)) {
  const name = path.basename(full);
  if (name.endsWith(".md")) {
    continue;
  }
  const bytes = fs.readFileSync(full);
  const hash = createHash("sha256").update(bytes).digest("hex");
  const seen = byName.get(name);
  if (seen && seen.hash !== hash) {
    throw new Error(`${name}: different files in ${seen.from} and ${full}`);
  }
  byName.set(name, { hash, from: full, bytes });
}

fs.mkdirSync(assetsDir, { recursive: true });
for (const [name, file] of byName) {
  fs.writeFileSync(path.join(assetsDir, name), file.bytes);
}
