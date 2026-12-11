// The unit suite: `pnpm exec nx test` runs it from the repository root,
// and it must pass in a fresh worktree with no build behind it. It
// covers the site's tests and the lib's alike. The Ruby oracle and
// the export snapshot check have their own suites and configs.

import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts"],
    // Coverage over the converter and the site's .ts modules; components (.tsx) are the browser
    // suite's layer and are not counted here.
    coverage: {
      provider: "v8",
      include: ["lib/**/*.ts", "src/**/*.ts"],
      reporter: ["text", "html"],
      reportsDirectory: "reports/coverage",
      // A floor, not a goal: adequacy is the mutation score's. Set a few points under the measured
      // coverage, so a real loss fails without pinning the current number.
      thresholds: {
        statements: 85,
        branches: 80,
        functions: 85,
        lines: 85,
      },
    },
  },
});
