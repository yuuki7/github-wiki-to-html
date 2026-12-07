/**
 * Mutation testing, scoped to the pure cores whose tests
 * are the unit suite's fastest: the URL builders, the
 * contents list, the storage helpers and the frame's
 * sizing arithmetic. The score is the suite's measured
 * adequacy for these modules — read it with
 * `bundle exec rake test:ts:mutation`, periodically, not
 * in the check chain: it runs minutes, not seconds.
 *
 * Baseline, measured 2026-12-07 on the scoped modules and
 * reproduced exactly when the runner changed from the
 * command runner to the Vitest runner: 96.49% (55 killed,
 * 2 survived, 29 errors). The two survivors are both in
 * storage.ts — removing the optional chain from
 * `store?.getItem` / `store?.setItem` — and are equivalent
 * mutants: with the store absent the direct call throws
 * into the same try/catch that already swallows it, and
 * the helpers answer null either way, so no test can tell
 * them apart. The errors are mutants the TypeScript
 * checker rejects.
 */
import type { PartialStrykerOptions } from "@stryker-mutator/api/core";

const config: PartialStrykerOptions = {
  packageManager: "npm",
  reporters: ["progress", "clear-text"],
  testRunner: "vitest",
  coverageAnalysis: "off",
  vitest: {
    configFile: "md-to-html/vitest.config.ts",
    dir: "md-to-html",
    pool: "forks",
  },
  checkers: ["typescript"],
  tsconfigFile: "md-to-html/tsconfig.json",
  mutate: [
    "md-to-html/lib/routing/urls.ts",
    "md-to-html/lib/pipeline/toc.ts",
    "md-to-html/lib/frame/storage.ts",
    "md-to-html/lib/frame/frame-layout.ts",
  ],
  files: ["md-to-html/**", "data/site.json", "package.json"],
  concurrency: 2,
};

export default config;
