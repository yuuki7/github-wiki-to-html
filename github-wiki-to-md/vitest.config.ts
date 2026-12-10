import { defineConfig } from "vitest/config";

// The converter's unit suite: fixtures the tests build themselves,
// no wiki checkout and no build behind them.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
  },
});
