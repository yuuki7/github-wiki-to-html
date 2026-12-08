// pnpm satisfies a package's peer dependencies from the
// project that installs it, so the Stryker TypeScript
// checker would receive this project's TypeScript 7, whose
// release has no classic compiler API for the checker to
// run on. Convert the checker's peer into its own regular
// dependency on TypeScript 6 (see pnpm-workspace.yaml).
// Remove this file once the checker supports the
// project's own TypeScript.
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
