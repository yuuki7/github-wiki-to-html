// The export snapshot check: compares the built site in out/ against the stored snapshots. `pnpm
// exec nx test-snapshot` builds first; it is never part of the unit suite, which must pass with no
// build behind it.

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/snapshot/**/*.test.ts"],
  },
});
