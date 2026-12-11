// Copies MathJax and its font packages into the built site's assets, so
// nothing loads from a CDN at runtime and tests work offline. Trees are
// copied whole apart from the pruning below: MathJax's loader builds its
// file names itself.

import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(rootDir, "out", "assets");
// The installed package's directory, found the way Node finds it: pnpm keeps
// each package's dependencies in its own node_modules, not in one root.
const require = createRequire(import.meta.url);
const packageDir = (name: string): string => path.dirname(require.resolve(`${name}/package.json`));

// Package parts no browser request can reach under the site's MathJax configuration (loader paths
// and font extensions): examples, type definitions, and the module formats and SVG output it does
// not load.
const unused = (relative: string): boolean => {
  const parts = relative.split(path.sep);
  if (parts.some((part) => ["examples", "def", "cjs", "mjs", "svg"].includes(part))) {
    return true;
  }
  const name = parts.at(-1) ?? "";
  return name.endsWith(".ts") || name === "svg.js" || name.startsWith("tsconfig");
};

const copies: [from: string, to: string][] = [
  ["mathjax", "mathjax"],
  // Font extension the configuration enables.
  ["@mathjax/mathjax-euler-font-extension", "mathjax-euler-extension"],
  // The default font, resolved through the `fonts` loader path.
  ["@mathjax/mathjax-newcm-font", path.join("mathjax-fonts", "mathjax-newcm-font")],
];

for (const [from, to] of copies) {
  const source = packageDir(from);
  const destination = path.join(assetsDir, to);
  fs.rmSync(destination, { recursive: true, force: true });
  fs.cpSync(source, destination, {
    recursive: true,
    dereference: true,
    filter: (entry) => entry === source || !unused(path.relative(source, entry)),
  });
}
