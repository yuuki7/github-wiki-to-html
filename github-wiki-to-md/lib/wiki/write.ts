/**
 * Writing the tree: confined paths only, stale generated files removed,
 * META.md written back last.
 * @packageDocumentation
 */

import fs from "node:fs";
import path from "node:path";
import { type MetaRow, writeMeta } from "../meta/index.ts";
import { WikiError } from "./errors.ts";

/**
 * Refuses empty or escaping output paths.
 * @param targetDir - The output directory.
 * @param outputs - The outputs to check, before anything is written.
 */
const verifyConfined = (targetDir: string, outputs: ReadonlyMap<string, string>): void => {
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
 * Removes generated files the build no longer produces.
 * @param targetDir - The output directory.
 * @param outputs - What this build produced.
 */
const cleanupStaleFiles = (targetDir: string, outputs: ReadonlyMap<string, string>): void => {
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

/** Writes every output, removes stale generated files, then writes META.md. */
export const writeOutputs = (
  targetDir: string,
  outputs: ReadonlyMap<string, string>,
  metaPath: string,
  metaRows: ReadonlyMap<string, MetaRow> | null,
): void => {
  verifyConfined(targetDir, outputs);
  fs.mkdirSync(targetDir, { recursive: true });
  for (const [relative, content] of outputs) {
    const destination = path.join(targetDir, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    const temp = `${destination}.tmp.${process.pid}`;
    try {
      fs.writeFileSync(temp, content);
      fs.renameSync(temp, destination);
    } finally {
      if (fs.existsSync(temp)) {
        fs.rmSync(temp);
      }
    }
  }
  cleanupStaleFiles(targetDir, outputs);
  if (metaRows) {
    writeMeta(metaPath, metaRows);
  }
};
