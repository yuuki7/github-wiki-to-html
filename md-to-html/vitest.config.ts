// The unit suite: `pnpm run test` runs it, and it must pass
// in a fresh worktree with no build behind it. The export
// snapshot check has its own config
// (vitest.export.config.ts) because it needs a built site.

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/snapshot/**"],
  },
});
