/**
 * Mutation testing, scoped to all of lib/ and the MathJax
 * config script: the score is the unit suite's measured
 * adequacy — read it with `bundle exec rake
 * test:ts:mutation`, periodically, not in the check
 * chain: it runs minutes, not seconds.
 *
 * Speed comes from per-test coverage (a mutant runs only
 * the tests that cover it) and from incremental mode,
 * which re-tests only what changed since the last run.
 * The incremental cache is local state, not committed.
 * Concurrency is left unset, so each machine uses its own
 * cores.
 *
 * Baseline, measured 2026-12-08 on the full scope on
 * the Mac (the standing seat for this measurement):
 * 69.84% overall — 688 killed, 2 timed out, 200
 * survived, 98 without coverage, 571 rejected or
 * errored (557 by the TypeScript checker, 14 at
 * runtime). The VM measured 69.64% the same day; the
 * difference is two mutants that timed out on the Mac
 * instead of surviving. The first scoped baseline (four
 * pure cores, 2026-12-07) was 96.49%; its two survivors,
 * both in storage.ts, are equivalent mutants — removing
 * the optional chain from `store?.getItem` /
 * `store?.setItem` changes nothing, because with the
 * store absent the direct call throws into the same
 * try/catch that already swallows it. Under per-test
 * coverage, mathjax-config.ts scored 0.00 with every
 * mutant uncovered: its test loaded the configuration as
 * a classic script by URL, outside the instrumented
 * module graph, so no test was mapped to it. That figure
 * is a coverage-mapping artifact, not an absence of
 * tests. The configuration has since become a lib module
 * its test imports directly; the score above stands as
 * the recorded baseline until the next periodic run.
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
