import type { NextConfig } from "next";

// Purely static: every page is generated at build time and the output is a directory any static
// host can serve; no server feature of the framework is used. Linting is its own Nx step (`pnpm
// exec nx check`); the build runs no lint pass of its own.
const nextConfig: NextConfig = {
  output: "export",
  // The workspace module ships TypeScript, which Next compiles only when
  // it is named here.
  transpilePackages: ["@wikinder/github-wiki"],
  // React Compiler trial (2026-12-10): the browser suite passes with it. Measured 2026-12-15
  // against off: home page scripts grow by ~10 KB (~5 KB gzipped), all JS by ~11 KB; no runtime
  // benefit measured yet. Keep only if one shows up; otherwise remove.
  reactCompiler: true,
};

export default nextConfig;
