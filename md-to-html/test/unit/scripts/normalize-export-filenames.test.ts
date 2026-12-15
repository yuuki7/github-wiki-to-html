import assert from "node:assert/strict";
import { test } from "vitest";
import { buildRenames } from "../../../scripts/normalize-export-filenames.ts";

// The rename map from exported names back to slugs: only slugs Next.js
// escapes appear, and two slugs escaping to one name are refused rather
// than silently overwriting each other in the map.
test("buildRenames maps each escaped name to its slug", () => {
  assert.deepEqual(
    [...buildRenames(["Bear", "A?B", "A#B", "100%"])],
    [
      ["A%3FB", "A?B"],
      ["A%23B", "A#B"],
    ],
  );
});

test("buildRenames refuses slugs escaping to one name, case aside", () => {
  // A%3fB and A%3FB escape to names differing only in case, one file on
  // a case-insensitive filesystem.
  assert.throws(() => buildRenames(["A%3fB", "A%3FB"]), /both escape to/u);
});
