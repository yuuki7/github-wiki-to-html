import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Copies MathJax and its font packages from the installed packages into the
// built site's assets, so nothing is loaded from a CDN at runtime (and tests
// work offline). Whole runtime trees: MathJax's loader builds its names itself.

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(rootDir, "out", "assets");

// Directories and files of the packages that no browser request can
// reach, for the configuration the site renders with.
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
  ["@mathjax/mathjax-euler-font-extension", "mathjax-euler-extension"],
  // The default font, resolved through the `fonts` loader path.
  ["@mathjax/mathjax-newcm-font", path.join("mathjax-fonts", "mathjax-newcm-font")],
];

for (const [from, to] of copies) {
  const source = path.join(rootDir, "node_modules", from);
  const destination = path.join(assetsDir, to);
  fs.rmSync(destination, { recursive: true, force: true });
  // The package is a pnpm symlink; copy what it points at.
  fs.cpSync(source, destination, {
    recursive: true,
    dereference: true,
    filter: (entry) => entry === source || !unused(path.relative(source, entry)),
  });
}
