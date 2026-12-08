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
};

export default nextConfig;
