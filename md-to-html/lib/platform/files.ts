import fs from "node:fs";
import path from "node:path";

// Filesystem walking, in one place: the content layer, the asset
// copy and the export renaming all walk a tree, and all three
// want the same deterministic order (the build's output must not
// depend on the directory's own order).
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
