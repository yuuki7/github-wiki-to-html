// The unit suite: `pnpm exec nx test` runs it from the repository root,
// and it must pass in a fresh worktree with no build behind it. It
// covers the site's tests and the converter's alike. The export
// snapshot check has its own config (.config/vitest.export.config.ts)
// because it needs a built site.

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/snapshot/**", "test/ruby/**"],
    // The unit suite's coverage of the layer it targets: lib/ is the
    // pure logic the unit tests are written against. Components are
    // the browser suite's layer, and app/ the framework's glue.
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts", "src/**/*.ts"],
      reporter: ["text", "html"],
      reportsDirectory: "reports/coverage",
      // A floor, not a goal: adequacy is the mutation score's
      // (see stryker.config.ts). These numbers are just under the
      // measured 87.07/83.51/88.77/86.87 (statements, branches,
      // functions, lines) so a real loss fails the run.
      thresholds: {
        statements: 85,
        branches: 80,
        functions: 85,
        lines: 85,
      },
    },
  },
});
