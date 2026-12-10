import fs from "node:fs";
import path from "node:path";

// Every HTML file in the built site, for the specs and the global
// setup that read the export as a set of files rather than as pages
// reached through the server.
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
