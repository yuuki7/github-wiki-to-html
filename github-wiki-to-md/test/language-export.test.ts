// The opt-in defaults: no META.md and no language is a complete export,
// and an unusable language value falls back to "und" everywhere it can
// reach a path -- never out of the output tree.

import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "vitest";
import { parsePageData } from "../lib/schema.ts";
import { getLanguageRoutes } from "../lib/routes.ts";
import type { WikiMetaRow } from "../lib/meta/row.ts";
import {
  buildOutputs,
  commitAll,
  makeScratch,
  openWiki,
  removeScratch,
  writeFile,
} from "./wiki-fixture.ts";

test("no META.md, no language: the export stands at the root and parses", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Home.md", "Home. See [[Foo]].");
    writeFile(scratchDir, "Foo.md", "Foo. ![[kuma.png]]");
    writeFile(scratchDir, "kuma.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]));
    commitAll(scratchDir, "initial");

    const { outputs, bytes, outDir } = await buildOutputs(scratchDir, {
      metaFile: null,
      siteLanguage: null,
    });
    fs.rmSync(outDir, { recursive: true, force: true });
    const foo = outputs.get("Foo.md");
    assert.ok(foo, [...outputs.keys()].join(", "));
    assert.equal(foo.includes('"language"'), false);
    assert.match(outputs.get("Home.md") ?? "", /"type": "special"/u);
    assert.equal((outputs.get("Home.md") ?? "").includes('"language"'), false);
    // The image sits beside the languageless pages that reference it.
    assert.deepEqual([...(bytes.get("kuma.png") ?? [])], [0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]);

    // The front matter the export wrote is what the schema accepts.
    const yaml = foo.split("---\n")[1] ?? "";
    const data = Object.fromEntries(
      yaml
        .trim()
        .split("\n")
        .map((line) => JSON.parse(`{${line}}`) as Record<string, string>)
        .flatMap((entry) => Object.entries(entry)),
    );
    const parsed = parsePageData(data, "Foo.md");
    assert.equal(parsed.type, "article");
    assert.equal(parsed.type === "article" ? parsed.language : "x", undefined);
  } finally {
    removeScratch(scratchDir);
  }
});

test("a rename with no language anywhere redirects at the root, language empty", async () => {
  const scratchDir = makeScratch();
  try {
    writeFile(scratchDir, "Old-name.md", "The old page.");
    commitAll(scratchDir, "initial");
    scratchDir.git("mv", "Old-name.md", "New-name.md");
    commitAll(scratchDir, "rename");

    const { outputs, outDir } = await buildOutputs(scratchDir, {
      metaFile: null,
      siteLanguage: null,
    });
    fs.rmSync(outDir, { recursive: true, force: true });
    // Empty stays no language: not "und", and no language directory.
    assert.equal(outputs.has("und/Old-name.md"), false);
    const redirect = outputs.get("Old-name.md");
    assert.ok(redirect, [...outputs.keys()].join(", "));
    assert.match(redirect, /"type": "redirect"/u);
    assert.match(redirect, /"language": ""/u);
    assert.match(outputs.get("New-name.md") ?? "", /"type": "article"/u);
  } finally {
    removeScratch(scratchDir);
  }
});

test("the site language is opaque; only its directory form falls back to und", async () => {
  const scratchDir = makeScratch();
  const warned: string[] = [];
  const original = console.warn;
  console.warn = (message: string) => warned.push(message);
  try {
    writeFile(scratchDir, "Home.md", "Home.");
    writeFile(scratchDir, "Foo.md", "Foo. ![[kuma.png]]");
    writeFile(scratchDir, "kuma.png", Buffer.from([0x89, 0x50]));
    commitAll(scratchDir, "initial");

    const wiki = await openWiki(scratchDir, { metaFile: null, siteLanguage: "../evil-9f3" });
    const outputs = wiki.toMarkdown();
    assert.ok(outputs.has("und/Foo.md"), [...outputs.keys()].join(", "));
    assert.ok(outputs.has("und/Home.md"));
    assert.ok(outputs.has("und/kuma.png"));
    for (const key of outputs.keys()) {
      assert.equal(key.includes(".."), false, key);
    }
    assert.match(outputs.get("und/Foo.md")?.toString() ?? "", /"language": "und"/u);
    assert.equal(wiki.getPage("Foo")?.language, "und");
    assert.equal(wiki.getPage("Home")?.language, "und");
    // One warning for the one bad value, however often it is consulted.
    assert.equal(warned.filter((message) => message.includes("evil-9f3")).length, 1);
  } finally {
    console.warn = original;
    removeScratch(scratchDir);
  }
});

test("redirect routes compare normalized languages, empty stays at the root", () => {
  const row = (values: Partial<WikiMetaRow> & { slug: string }): WikiMetaRow => ({
    title: values.slug,
    author: "",
    creationDate: "",
    modifiedDate: "",
    language: "",
    redirectTo: "Foo",
    label: "",
    ...values,
  });
  const meta = new Map<string, WikiMetaRow>([
    ["Bad", row({ slug: "Bad", language: "../evil-route" })],
    ["None", row({ slug: "None", language: "" })],
    ["Ja", row({ slug: "Ja", language: "ja" })],
  ]);
  const original = console.warn;
  console.warn = () => {};
  try {
    // The row's unusable language normalizes to und, so reading in und
    // is reading in its own language.
    assert.equal(getLanguageRoutes(meta, "und").get("Bad"), "");
    // No language is the root, from any reading language.
    assert.equal(getLanguageRoutes(meta, "en").get("None"), "");
    assert.equal(getLanguageRoutes(meta, "ja").get("Ja"), "");
  } finally {
    console.warn = original;
  }
});
