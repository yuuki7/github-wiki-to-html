import type { NextConfig } from "next";

// Next.js configuration. The site is a purely static app:
// every page is generated at build time, and the output is a
// directory of files that any static host can serve. No server
// feature of the framework is used.

const nextConfig: NextConfig = {
  output: "export",
  // Linting is its own step (`npm run lint`, in `rake check`),
  // run from md-to-html against eslint.config.ts. The build's
  // own lint pass cannot be used for it: Next runs ESLint
  // from the caller's working directory, and invoked from the
  // repository root it finds no config there and reports
  // "Could not find config file" on every build.
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
