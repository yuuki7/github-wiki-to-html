// The detached-comment rule's judgment, pinned at its boundary: comment and
// code tokens in, the detached blocks out, plus one run through Oxlint itself
// so the token shape the adapter reads is pinned against the real linter.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";
import { findDetachedComments, type Token } from "./comment-rules.ts";

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// Ranges only have to order the tokens the way the lines do.
function makeToken(type: string, value: string, line: number, endLine = line): Token {
  return {
    type,
    value,
    range: [line * 100, line * 100 + 10],
    loc: { start: { line }, end: { line: endLine } },
  };
}

function makeComment(line: number, endLine = line): Token {
  return makeToken("Line", "note", line, endLine);
}

function makeCode(value: string, line: number): Token {
  return makeToken("Punctuator", value, line);
}

function countDetached(comments: Token[], codeTokens: Token[]): number {
  return findDetachedComments(comments, codeTokens).length;
}

test("a comment directly above code is attached", () => {
  assert.equal(countDetached([makeComment(2)], [makeCode("x", 1), makeCode("y", 3)]), 0);
});

test("a comment above a blank line is detached", () => {
  assert.equal(countDetached([makeComment(2)], [makeCode("x", 1), makeCode("y", 4)]), 1);
});

test("a doc block left before a closing punctuator is detached", () => {
  for (const closer of ["}", "]", ")"]) {
    const comments = [makeToken("Block", "* removed member ", 3)];
    const code = [makeCode(";", 2), makeCode(closer, 4)];
    assert.equal(countDetached(comments, code), 1, closer);
  }
});

test("a comment above a string holding a brace is attached to the string", () => {
  const comments = [makeComment(2)];
  const code = [makeCode(";", 1), makeToken("String", "}", 3)];
  assert.equal(countDetached(comments, code), 0);
});

test("the module header may stand off from the code", () => {
  assert.equal(countDetached([makeComment(1), makeComment(2)], [makeCode("x", 4)]), 0);
});

test("a file holding only comments has no header", () => {
  assert.equal(countDetached([makeComment(1)], []), 1);
});

test("a lone trailing comment is attached to the code before it", () => {
  // Same line as the code before it, a closing brace on the next line.
  const trailing = makeToken("Line", "note", 2);
  trailing.range = [210, 220];
  assert.equal(countDetached([trailing], [makeCode(";", 2), makeCode("}", 3)]), 0);
});

test("a comment riding on a trailing comment must attach to what follows", () => {
  const trailing = makeToken("Line", "note", 2);
  trailing.range = [210, 220];
  const riding = makeComment(3);
  const detached = findDetachedComments([trailing, riding], [makeCode(";", 2), makeCode("y", 5)]);
  assert.deepEqual(
    detached.map((comment) => comment.loc.start.line),
    [3],
  );
  assert.equal(countDetached([trailing, riding], [makeCode(";", 2), makeCode("y", 4)]), 0);
});

test("a run of comments is one block, reported once at its first comment", () => {
  const comments = [makeComment(2), makeComment(3), makeComment(4)];
  const detached = findDetachedComments(comments, [makeCode("x", 1), makeCode("}", 5)]);
  assert.deepEqual(
    detached.map((comment) => comment.loc.start.line),
    [2],
  );
});

test("a comment at the end of the file is detached", () => {
  assert.equal(countDetached([makeComment(3)], [makeCode(";", 1)]), 1);
});

test("Oxlint reports the orphan doc and passes the attached comment", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "comment-rules-"));
  try {
    fs.writeFileSync(
      path.join(dir, "orphan.ts"),
      "interface Thing {\n  name: string;\n\n  /** Removed member. */\n}\n\nexport type { Thing };\n",
    );
    fs.writeFileSync(
      path.join(dir, "attached.ts"),
      "interface Thing {\n  /** The name. */\n  name: string;\n}\n\nexport type { Thing };\n",
    );
    const config = path.join(dir, "oxlint.json");
    fs.writeFileSync(
      config,
      JSON.stringify({
        jsPlugins: [path.join(repoRoot, "lint/comment-rules.ts")],
        rules: { "comment-rules/no-detached-comment": "error" },
      }),
    );
    const oxlint = path.join(repoRoot, "node_modules/.bin/oxlint");
    const run = (file: string) =>
      spawnSync(
        oxlint,
        ["-c", config, "-A", "all", "-D", "comment-rules/no-detached-comment", file],
        {
          encoding: "utf8",
        },
      );
    const orphan = run(path.join(dir, "orphan.ts"));
    assert.equal(orphan.status, 1, orphan.stdout + orphan.stderr);
    assert.match(orphan.stdout, /no-detached-comment/u);
    const attached = run(path.join(dir, "attached.ts"));
    assert.equal(attached.status, 0, attached.stdout + attached.stderr);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
