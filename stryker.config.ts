/** Mutation testing over the converter's and the site's TypeScript modules
 * (not components): the score is the unit suite's measured adequacy, read
 * with `pnpm exec nx test-mutation` periodically -- minutes, not the check
 * chain. Speed comes from per-test coverage and incremental mode (local
 * cache, not committed). */
import type { PartialStrykerOptions } from "@stryker-mutator/api/core";

const config: PartialStrykerOptions = {
  packageManager: "pnpm",
  // Named explicitly: default glob discovery looks beside the core package,
  // which pnpm's isolated layout does not provide.
  plugins: ["@stryker-mutator/typescript-checker", "@stryker-mutator/vitest-runner"],
  reporters: ["progress", "clear-text"],
  testRunner: "vitest",
  coverageAnalysis: "perTest",
  incremental: true,
  vitest: {
    configFile: "vitest.config.ts",
    dir: ".",
    pool: "forks",
  },
  checkers: ["typescript"],
  tsconfigFile: "tsconfig.json",
  mutate: ["lib/**/*.ts", "src/**/*.ts"],
  ignorePatterns: [
    "**",
    "!lib/**",
    "!src/**",
    "!scripts/**",
    "!bin/**",
    "!test/**",
    "!public/**",
    "!*.config.ts",
    "!oxlint.json",
    "!knip.json",
    "!.pnpmfile.mjs",
    "!.oxfmtignore",
    "!tsconfig.json",
    "!next.config.ts",
    "!postcss.config.ts",
    "!data/site.json",
    "!package.json",
    // Build output and vendored gems: nothing in them is mutated or tested, and the sandbox copy
    // must not carry them.
    ".next/**",
    "out/**",
    "vendor/**",
  ],
};

export default config;
