/**
 * Mutation testing over src/: the score is the unit suite's measured
 * adequacy. Read it with `pnpm exec nx test-mutation md-to-html`, periodically --
 * minutes, not the check chain. Speed is per-test coverage plus incremental
 * mode (local cache, not committed); no baseline is recorded for this tree yet.
 */

/**
 * The plugins are named explicitly: default glob discovery looks for them
 * beside the core package, which pnpm's isolated layout does not provide. The
 * .next directory is left out of the sandbox: it cannot be copied by file.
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
    configFile: "vitest.config.ts",
    dir: ".",
    pool: "forks",
  },
  checkers: ["typescript"],
  tsconfigFile: "tsconfig.json",
  mutate: ["src/**/*.ts"],
  ignorePatterns: [
    "**",
    "!src/**",
    "!test/**",
    "!scripts/**",
    "!public/**",
    "!*.config.ts",
    "!tsconfig.json",
    "!package.json",
    ".next/**",
    "out/**",
  ],
};

export default config;
