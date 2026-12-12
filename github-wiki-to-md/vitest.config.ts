import { defineConfig } from "vitest/config";

// The module's unit suite: fixtures the tests build themselves, no wiki
// and no build behind it. The Gollum check has its own config
// (vitest.ruby.config.ts).
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/ruby/**"],
    coverage: {
      provider: "v8",
      include: ["lib/*.ts"],
      reporter: ["text", "html"],
      reportsDirectory: "reports/coverage",
    },
  },
});
