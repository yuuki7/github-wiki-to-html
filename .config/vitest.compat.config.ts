// The Gollum compatibility check: it needs the wiki submodule, the
// converted Markdown and the Ruby oracle's gems, so it is its own suite
// (`pnpm exec nx test-compat`), never part of the unit run.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/compat/**/*.test.ts"],
    testTimeout: 120_000,
  },
});
