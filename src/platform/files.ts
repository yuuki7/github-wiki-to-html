import fs from "node:fs";
import path from "node:path";

// Recursive file walk in sorted-name, depth-first order, shared so build
// output never depends on directory order. Symlinks are followed.
export const walkFiles = (
  dir: string,
  options: { skipDirectory?: (name: string) => boolean } = {},
): string[] => {
  const files: string[] = [];
  const walk = (current: string): void => {
    for (const name of fs.readdirSync(current).sort()) {
      const full = path.join(current, name);
      if (fs.statSync(full).isDirectory()) {
        if (!options.skipDirectory?.(name)) {
          walk(full);
        }
      } else {
        files.push(full);
      }
    }
  };
  walk(dir);
  return files;
};
