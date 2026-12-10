import { defineConfig } from "@playwright/test";

// Browser tests, run against the built site in out/ at the
// repository root, served as the preview serves it. Build the site
// first (bundle exec rake build:site), then run these with
// bundle exec rake test:browser. Paths here are relative to this
// file (.config/), so they climb one level. The unit tests in
// test/ are the other half:
// they pin the arrangement's arithmetic, these pin its
// behaviour in a real browser — the crossings of the
// screen's kinds, the drags, the fits — where a wrong
// reading of the arrangement only shows as a window in
// the wrong place.
export default defineConfig({
  testDir: "../test/browser",
  outputDir: "../test-results",
  timeout: 60_000,
  // Two workers: the suite is wait-bound more than
  // CPU-bound, so this measured barely faster than one
  // (65s against 67s, 2026-12-07) — it is kept because it
  // costs nothing and a machine with more cores can use
  // it. The budget that matters is the suite's two
  // minutes (see AGENTS.md, Test design).
  workers: 2,
  // Fails at once, before any test runs, when the built
  // site is incomplete — see test/browser/global-setup.ts.
  globalSetup: "../test/browser/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:4322",
    // A failed test keeps its trace and a screenshot: the
    // console messages and the network record are in the
    // trace. Without them a failure leaves only a snapshot
    // of the page's DOM, which shows that the page broke
    // but never why — the client-side exceptions of
    // 2026-12-07 stayed unexplained for exactly that
    // reason.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm exec serve -l tcp://127.0.0.1:4322 out",
    // The server serves the repository root's export, not this file's
    // directory.
    cwd: "..",
    url: "http://127.0.0.1:4322",
    // Never reuse a server already on the port: in a tree
    // of worktrees, that server may be serving another
    // worktree's build, and the tests would silently run
    // against the wrong site. A port already held is an
    // error the reader can act on; a wrong build is not.
    reuseExistingServer: false,
  },
});
