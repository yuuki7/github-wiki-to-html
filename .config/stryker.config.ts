/**
 * Mutation testing over lib/ and src/: the score is the unit suite's measured adequacy, read
 * with `pnpm exec nx test-mutation` periodically -- minutes, not the check chain. Speed
 * comes from per-test coverage and incremental mode (local cache, not committed). No
 * baseline is recorded for this tree (the last, 69.84% on 2026-12-08, predates the
 * TypeScript converter); next run record one here, triaging equivalents/survivors.
 */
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
  // Concurrency is left unset, so each machine uses its own cores.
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
    // The build directory cannot be copied into the sandbox by file, and
    // nothing in it is mutated or tested.
    ".next/**",
    "out/**",
    "vendor/**",
  ],
};

export default config;
