import fs from "node:fs";
import path from "node:path";
import { WikiError } from "./errors.ts";

/**
 * Refuses empty or escaping output paths, checked lexically before any
 * filesystem write; symlinks inside the tree are not followed or checked.
 */
export const verifyConfined = (targetDir: string, outputs: ReadonlyMap<string, string>): void => {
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

/**
 * Removes files the build no longer produces: any `.md`, image or `.tmp` file
 * under the output tree not in the output set. Other files stay, and
 * directories left empty are removed.
 */
export const cleanupStaleFiles = (
  targetDir: string,
  outputs: ReadonlyMap<string, string>,
): void => {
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
