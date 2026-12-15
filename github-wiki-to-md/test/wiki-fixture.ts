// A scratch git repository the tests build themselves: real history, no
// test wiki, no site build. Opening defaults to the CLI's shape; a test
// for the opt-in defaults overrides both to null explicitly.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Wiki } from "../lib/index.ts";
import { writeMarkdownTree } from "../lib/write.ts";

export interface Scratch {
  dir: string;
  git: (...args: string[]) => void;
}

export type WikiTestOptions = NonNullable<Parameters<typeof Wiki.open>[1]>;

export function makeScratch(): Scratch {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-converter-"));
  const git = (...args: string[]): void => {
    execFileSync("git", args, {
      cwd: dir,
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: "2025-01-01T00:00:00Z",
        GIT_COMMITTER_DATE: "2025-01-01T00:00:00Z",
      },
    });
  };
  git("init", "-q");
  git("config", "user.name", "fixture");
  git("config", "user.email", "fixture@example.test");
  return { dir, git };
}

export function writeFile(scratchDir: Scratch, name: string, content: string | Buffer): void {
  fs.writeFileSync(path.join(scratchDir.dir, name), content);
}

export function commitAll(scratchDir: Scratch, message: string): void {
  scratchDir.git("add", "-A");
  scratchDir.git("commit", "-qm", message);
}

export function removeScratch(scratchDir: Scratch): void {
  fs.rmSync(scratchDir.dir, { recursive: true, force: true });
}

export function openWiki(
  scratchDir: Scratch,
  options: WikiTestOptions = {},
): ReturnType<typeof Wiki.open> {
  return Wiki.open(scratchDir.dir, {
    metaFile: path.join(scratchDir.dir, "META.md"),
    siteLanguage: "en",
    ...options,
  });
}

function walkFiles(dir: string, base = dir): string[] {
  return fs.readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return fs.statSync(full).isDirectory() ? walkFiles(full, base) : [path.relative(base, full)];
  });
}

/**
 * One export written to a scratch tree and read back: text outputs as
 * text, every output also as its raw bytes (an asset's bytes are the
 * contract, and a UTF-8 read-back cannot see them break). META.md is
 * written back only when one is in use.
 */
export async function buildOutputs(
  scratchDir: Scratch,
  options: WikiTestOptions = {},
): Promise<{ outputs: Map<string, string>; bytes: Map<string, Buffer>; outDir: string }> {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-out-"));
  const wiki = await openWiki(scratchDir, options);
  writeMarkdownTree(outDir, wiki.toMarkdown());
  if (options.metaFile !== null) {
    wiki.writeMeta();
  }
  const outputs = new Map<string, string>();
  const bytes = new Map<string, Buffer>();
  for (const file of walkFiles(outDir)) {
    const content = fs.readFileSync(path.join(outDir, file));
    bytes.set(file, content);
    outputs.set(file, content.toString("utf8"));
  }
  return { outputs, bytes, outDir };
}
