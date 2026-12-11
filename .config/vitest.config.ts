// The unit suite: `pnpm exec nx test` runs it from the repository root,
// and it must pass in a fresh worktree with no build behind it. It
// covers the site's tests and the lib's alike. The Ruby oracle and
// the export snapshot check have their own suites and configs.

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts"],
    // Coverage of the logic the unit tests target: the lib and the
    // site's TypeScript modules. Components are the browser suite's
    // layer, and the app directory is the framework's glue.
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts", "src/**/*.ts"],
      reporter: ["text", "html"],
      reportsDirectory: "reports/coverage",
      // A floor, not a goal: adequacy is the mutation score's (see
      // the mutation config). Just under the measured 87.07/83.51/88.77/86.87
      // (statements, branches, functions, lines), so a real loss fails.
      thresholds: {
        statements: 85,
        branches: 80,
        functions: 85,
        lines: 85,
      },
    },
  },
});
