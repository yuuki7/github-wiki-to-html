// Generated asset: Expressive Code's own modules (the copy button), written into the one asset the
// shell loads on every page. Generated in the same build from the same expressiveCodeBaseOptions
// the pipeline renders with, so the two cannot drift.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRenderer } from "rehype-expressive-code";
import { expressiveCodeBaseOptions } from "../src/pipeline/expressive-code.ts";

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outPath = path.join(rootDir, "public", "assets", "js", "expressive-code.js");

const renderer = await createRenderer(expressiveCodeBaseOptions);
await fs.promises.mkdir(path.dirname(outPath), { recursive: true });
await fs.promises.writeFile(outPath, `${renderer.jsModules.join("\n")}\n`);
