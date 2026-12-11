// pnpm satisfies peer dependencies from the installing project, so Stryker's TypeScript checker
// would get this project's TypeScript 7, which has no classic compiler API. Convert its peer into
// its own dependency on TypeScript 6; the workspace settings carry the other half. Remove once the
// checker supports the project's TypeScript.
function readPackage(pkg) {
  if (
    pkg.name === "@stryker-mutator/typescript-checker" &&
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
