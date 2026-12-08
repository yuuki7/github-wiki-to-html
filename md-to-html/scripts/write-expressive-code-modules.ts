// Writes Expressive Code's own JavaScript modules — the
// copy button's behaviour — into the one asset the shell
// loads on every page. Expressive Code means the modules
// to be included once per page, but this site's pages are
// reached by in-place navigation, which cannot run the
// scripts a page's document carries; so the pipeline does
// not emit them into pages (see lib/pipeline/expressive-code.ts),
// the shell loads this asset once instead (see
// components/ExpressiveCodeScripts.tsx), and the modules
// work on every page from there. The asset is generated
// from the same options the pipeline renders with, so it
// cannot drift from the markup it serves.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRenderer } from "rehype-expressive-code";
import { expressiveCodeBaseOptions } from "../lib/pipeline/expressive-code.ts";

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const outPath = path.join(rootDir, "md-to-html", "public", "assets", "js", "expressive-code.js");

const renderer = await createRenderer(expressiveCodeBaseOptions);
await fs.promises.mkdir(path.dirname(outPath), { recursive: true });
await fs.promises.writeFile(outPath, `${renderer.jsModules.join("\n")}\n`);
