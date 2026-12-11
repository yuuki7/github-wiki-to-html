import fs from "node:fs";
import path from "node:path";

// All HTML files under dir, recursively, in filesystem order: the
// export read as files, not via the server.
export const htmlFiles = function* htmlFiles(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* htmlFiles(full);
    } else if (entry.name.endsWith(".html")) {
      yield full;
    }
  }
};
