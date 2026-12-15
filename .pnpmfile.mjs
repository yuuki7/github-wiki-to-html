// pnpm satisfies peer dependencies from the installing project, so a tool
// needing the classic compiler API would get TypeScript 7, which has none.
// Stryker's TS checker, TypeDoc and eslint-plugin-tsdoc each get their own
// TypeScript 6 instead (the workspace settings carry Stryker's core).
// Remove each conversion once that tool supports the project's TypeScript.
function readPackage(pkg) {
  if (pkg.name === "eslint-plugin-jsdoc" && pkg.peerDependencies) {
    // Oxlint is the host; the ESLint package itself is never installed.
    delete pkg.peerDependencies.eslint;
  }
  if (
    (pkg.name === "@stryker-mutator/typescript-checker" ||
      pkg.name === "typedoc" ||
      pkg.name === "eslint-plugin-tsdoc") &&
    pkg.peerDependencies &&
    pkg.peerDependencies.typescript
  ) {
    pkg.dependencies = {
      ...pkg.dependencies,
      typescript: "npm:@typescript/typescript6@^6.0.2",
    };
    delete pkg.peerDependencies.typescript;
  }
  return pkg;
}

export default {
  hooks: {
    readPackage,
  },
};
