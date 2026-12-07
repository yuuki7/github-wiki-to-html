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
 * Baseline, measured 2026-12-08 on the full scope in the
 * VM (45 minutes, concurrency 2; the standing seat for
 * this measurement is the Mac, so the first Mac run
 * re-baselines): 69.64% overall — 688 killed, 202
 * survived, 98 without coverage, 571 rejected by the
 * TypeScript checker. The first scoped baseline (four
 * pure cores, 2026-12-07) was 96.49%; its two survivors,
 * both in storage.ts, are equivalent mutants — removing
 * the optional chain from `store?.getItem` /
 * `store?.setItem` changes nothing, because with the
 * store absent the direct call throws into the same
 * try/catch that already swallows it. Under per-test
 * coverage, mathjax-config.ts scores 0.00 with every
 * mutant uncovered: its test pins the compiled script's
 * output, not the source lines, so no test is mapped to
 * it. That figure is a coverage-mapping artifact, not an
 * absence of tests.
 */
import type { PartialStrykerOptions } from "@stryker-mutator/api/core";

const config: PartialStrykerOptions = {
  packageManager: "npm",
  reporters: ["progress", "clear-text"],
  testRunner: "vitest",
  coverageAnalysis: "perTest",
  incremental: true,
  vitest: {
    configFile: "md-to-html/vitest.config.ts",
    dir: "md-to-html",
    pool: "forks",
  },
  checkers: ["typescript"],
  tsconfigFile: "md-to-html/tsconfig.json",
  mutate: [
    "md-to-html/lib/**/*.ts",
    "md-to-html/scripts/mathjax-config.ts",
  ],
  files: ["md-to-html/**", "data/site.json", "package.json"],
};

export default config;
