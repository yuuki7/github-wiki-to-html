import assert from "node:assert/strict";
import { test } from "vitest";
import { isSafeSlug, slugForTitle, titleForSlug } from "../../../lib/github-wiki/slugs.ts";

test("a title's spaces become hyphens, and only those", () => {
  assert.equal(slugForTitle("Hello world"), "Hello-world");
  assert.equal(slugForTitle("  padded  "), "padded");
  // Everything else passes through, the wiki's own characters too.
  assert.equal(slugForTitle("2次方程式が嫌い"), "2次方程式が嫌い");
  assert.equal(slugForTitle("it's a-b"), "it's-a-b");
});

test("a slug's hyphens read as spaces, and the mapping is lossy", () => {
  assert.equal(titleForSlug("Hello-world"), "Hello world");
  assert.equal(titleForSlug("it's-a-b"), "it's a b");
  // A title with a real hyphen cannot round-trip: the slug keeps it,
  // and reading the slug back gives a space.
  assert.equal(slugForTitle("a-b"), "a-b");
  assert.notEqual(titleForSlug(slugForTitle("a-b")), "a-b");
});

test("a safe slug is a plain, visible, bounded path segment", () => {
  assert.equal(isSafeSlug("Hello-world"), true);
  assert.equal(isSafeSlug("2次方程式が嫌い"), true);
  assert.equal(isSafeSlug(""), false);
  assert.equal(isSafeSlug("."), false);
  assert.equal(isSafeSlug(".."), false);
  assert.equal(isSafeSlug("a/b"), false);
  assert.equal(isSafeSlug("a\\b"), false);
  assert.equal(isSafeSlug(".hidden"), false);
  // The 252-byte cap leaves room for ".md".
  assert.equal(isSafeSlug("a".repeat(252)), true);
  assert.equal(isSafeSlug("a".repeat(253)), false);
  // The cap is in bytes, not characters.
  assert.equal(isSafeSlug("あ".repeat(84)), true);
  assert.equal(isSafeSlug("あ".repeat(85)), false);
});
