/**
 * Mutation testing over lib/ and src/: the score is the unit suite's measured
 * adequacy. Read it with `pnpm exec nx test-mutation`, periodically -- minutes,
 * not the check chain. Speed comes from per-test coverage and incremental mode
 * (local cache, not committed); no baseline is recorded for this tree yet.
 */

/**
 * The plugins are named explicitly: default glob discovery looks for them
 * beside the core package, which pnpm's isolated layout does not provide. The
 * .next directory is excluded from the sandbox: it cannot be copied by file.
 */
import type { PartialStrykerOptions } from "@stryker-mutator/api/core";

const config: PartialStrykerOptions = {
  packageManager: "pnpm",
  plugins: ["@stryker-mutator/typescript-checker", "@stryker-mutator/vitest-runner"],
  reporters: ["progress", "clear-text"],
  testRunner: "vitest",
  coverageAnalysis: "perTest",
  incremental: true,
  vitest: {
    configFile: ".config/vitest.config.ts",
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
    "!.config/**",
    "!tsconfig.json",
    "!next.config.ts",
    "!postcss.config.ts",
    "!data/site.json",
    "!package.json",
    ".next/**",
    "out/**",
    "vendor/**",
  ],
};

export default config;
