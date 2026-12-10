import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Copies MathJax and the Euler font extension from the installed
// packages into the built site's assets. The site then loads no
// third-party script at runtime: the reader's browser fetches the
// components and fonts it needs from our own host, and the site
// works offline (and its tests work without a CDN).
//
// The whole package trees are copied because MathJax's loader
// resolves components and fonts relative to startup.js, at run time,
// from names it builds itself; a hand-picked subset would break the
// first component the configuration did not name in advance.

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const assetsDir = path.join(rootDir, "md-to-html", "out", "assets");

const copies: [from: string, to: string][] = [
  ["mathjax", "mathjax"],
  ["@mathjax/mathjax-euler-font-extension", "mathjax-euler-extension"],
];

for (const [from, to] of copies) {
  const source = path.join(rootDir, "node_modules", from);
  const destination = path.join(assetsDir, to);
  fs.rmSync(destination, { recursive: true, force: true });
  // The package is a pnpm symlink; copy what it points at.
  fs.cpSync(source, destination, { recursive: true, dereference: true });
}
