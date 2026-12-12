// pnpm satisfies peer dependencies from the installing project, so a dev tool that needs the
// classic compiler API (Stryker's TS checker, TypeDoc) would get this project's TypeScript 7. Convert its peer into
// its own dependency on TypeScript 6; the workspace settings carry the other half. Remove once the
// checker supports the project's TypeScript.
function readPackage(pkg) {
  if (pkg.name === "eslint-plugin-jsdoc" && pkg.peerDependencies) {
    // Oxlint is the host; the ESLint package itself is never installed.
    delete pkg.peerDependencies.eslint;
  }
  if (
    (pkg.name === "@stryker-mutator/typescript-checker" || pkg.name === "typedoc" || pkg.name === "eslint-plugin-tsdoc") &&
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
