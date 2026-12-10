import type { NextConfig } from "next";

// Next.js configuration. The site is a purely static app:
// every page is generated at build time, and the output is a
// directory of files that any static host can serve. No server
// feature of the framework is used.

// Linting is its own step (the `lint` target in
// `project.json`, run by `rake check:ts`); the build runs
// no lint pass of its own.
const nextConfig: NextConfig = {
  output: "export",
  // The React Compiler memoizes components and hooks at build time.
  // Measured on 2026-12-10: the browser suite (80 tests) passes with
  // it, and the home page's scripts grow by ~77 KB (1,418,685 to
  // 1,495,959 bytes) for its runtime. Kept as a trial.
  reactCompiler: true,
};

export default nextConfig;
