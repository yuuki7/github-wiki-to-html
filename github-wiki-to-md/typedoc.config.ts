// The API documentation covers the package's public surface only: the entry
// points are the package.json exports, so a new or narrowed export changes
// the documentation with it and internal modules never become API pages.
// TypeDoc does not discover a .ts config by itself; the docs targets name
// this file through --options.

import fs from "node:fs";

const packageJson = JSON.parse(
  fs.readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { exports: Record<string, unknown> };

const entryPoints = Object.values(packageJson.exports).map((entry) => {
  if (typeof entry !== "string") {
    throw new Error(`typedoc: package export is not a plain path: ${JSON.stringify(entry)}`);
  }
  return entry;
});

export default {
  entryPoints,
  out: "docs",
  tsconfig: "tsconfig.json",
  excludePrivate: true,
  excludeInternal: true,
  githubPages: false,
  // Source links name the branch, not the commit: a commit hash in the
  // generated pages would make the freshness check fail after every commit.
  // The template is explicit because the remote's spelling (SSH or HTTPS)
  // must not change the generated pages.
  gitRevision: "main",
  // A worktree's .git is a file, which TypeDoc's repository discovery
  // does not recognize, so source links would vanish there. Assuming
  // the repository makes generation identical in every checkout; the
  // template carries the lib prefix the assumed root leaves off.
  sourceLinkTemplate:
    "https://github.com/yuuki7/github-wiki-to-html/blob/{gitRevision}/github-wiki-to-md/lib/{path}#L{line}",
  disableGit: true,
  cleanOutputDir: true,
  plugin: ["typedoc-plugin-markdown"],
  readme: "none",
  entryFileName: "index.md",
  hidePageHeader: true,
  indexFormat: "table",
  parametersFormat: "table",
  propertiesFormat: "table",
  interfacePropertiesFormat: "table",
  typeDeclarationFormat: "table",
  expandObjects: true,
  useCodeBlocks: true,
};
