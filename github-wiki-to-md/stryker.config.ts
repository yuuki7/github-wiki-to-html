/**
 * Mutation testing over the module's own sources: the score is the unit
 * suite's measured adequacy. Read it with `pnpm exec nx test-mutation
 * github-wiki-to-md`, periodically -- minutes, not the check chain. Speed is
 * per-test coverage plus incremental mode (local cache, not committed).
 */

/**
 * The plugins are named explicitly: default glob discovery looks for them
 * beside the core package, which pnpm's isolated layout does not provide.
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
  mutate: ["lib/*.ts"],
  ignorePatterns: [
    "**",
    "!lib/*.ts",
    "!test/**",
    "!tsconfig.json",
    "!package.json",
    "!*.config.ts",
  ],
};

export default config;
