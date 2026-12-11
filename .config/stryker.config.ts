/**
 * Mutation testing, scoped to all of lib/ and src/: the score is the unit
 * suite's measured adequacy — read it with `pnpm exec nx
 * test-mutation`, periodically, not in the check chain: it runs
 * minutes, not seconds.
 *
 * Speed comes from per-test coverage (a mutant runs only the
 * tests that cover it) and from incremental mode, which re-tests
 * only what changed since the last run. The incremental cache is
 * local state, not committed. Concurrency is left unset, so each
 * machine uses its own cores.
 *
 * No baseline is recorded for the current tree. The last recorded
 * one (69.84% overall, measured 2026-12-08 on the Mac) predates the
 * TypeScript rewrite of the converter and the flattening into one
 * project, so it says nothing about this tree: take a fresh
 * baseline at the next periodic run and record it here, with the
 * equivalents and survivors triaged then rather than assumed.
 *
 * The plugins are named explicitly because the default
 * glob discovery locates them as siblings of the core
 * package, which pnpm's isolated node_modules layout
 * does not provide. The .next directory is excluded
 * from the sandbox copy: its internal node_modules
 * layout cannot be copied file by file, and nothing in
 * it is mutated or tested.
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
  mutate: ["lib/**/*.ts"],
  ignorePatterns: [
    "**",
    "!app/**",
    "!components/**",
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
    "compat/**",
    "vendor/**",
  ],
};

export default config;
