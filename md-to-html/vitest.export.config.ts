// The export snapshot check: compares the built site in
// `out/` against the stored snapshots under
// `test/snapshot/__snapshots__/`. It runs only on demand,
// after a build — never as part of the unit suite, which
// must pass with no build behind it.

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/snapshot/**/*.test.ts"],
  },
});
