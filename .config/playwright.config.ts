// Browser tests against the built site in out/, served as the preview
// serves it: build first (pnpm exec nx build), then pnpm exec nx test-browser.
// Paths here are relative to this file (.config/), so they climb one level.
// The unit tests in test/ pin the arrangement's arithmetic; these pin its
// behaviour in a real browser, where a wrong reading shows as a wrong window.

import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "../test/browser",
  outputDir: "../test-results",
  timeout: 60_000,
  // Two workers: the suite is wait-bound more than CPU-bound, so it measured
  // barely faster than one (65s vs 67s); a bigger machine can use more. The
  // budget that matters is two minutes (AGENTS.md, Test design).
  workers: 2,
  // Fails at once, before any test runs, when the built
  // site is incomplete — see test/browser/global-setup.ts.
  globalSetup: "../test/browser/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:4322",
    // Keep a failed test's trace and screenshot: the console messages and the
    // network record live in the trace, without which a failure shows only
    // that the page broke, never why.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm exec serve -l tcp://127.0.0.1:4322 out",
    // The server serves the repository root's export, not this file's
    // directory.
    cwd: "..",
    url: "http://127.0.0.1:4322",
    // Never reuse a server already on the port: in a worktree tree it may
    // serve another worktree's build, and the tests would silently run
    // against the wrong site.
    reuseExistingServer: false,
  },
});
