import {
  type RehypeExpressiveCodeOptions,
  createRenderer,
  definePlugin,
} from "rehype-expressive-code";
import { bundledLanguagesInfo } from "shiki";

// The display name of each language Shiki knows, by its ID and
// by each of its aliases: py is an alias of Python, for example.
// A language Shiki does not know is missing here, and the
// language title plugin below falls back to the ID itself.
const languageNames = new Map<string, string>();
for (const info of bundledLanguagesInfo) {
  languageNames.set(info.id, info.name);
  for (const alias of info.aliases ?? []) {
    languageNames.set(alias, info.name);
  }
}

// An Expressive Code plugin that titles every code block
// with its language. Expressive Code shows a frame title
// only when the block itself sets one, so a block without
// a title would show nothing. Setting the title here, from
// the language's display name, keeps the language visible
// on every block through the title display Expressive Code
// already has.
const languageTitle = definePlugin({
  name: "Language title",
  hooks: {
    // Runs after the frames plugin has had its chance to
    // find a title in the block's meta string or a file name
    // comment, and fills in the language only when neither
    // gave one.
    preprocessCode: ({ codeBlock }) => {
      // Plain text blocks have no language worth showing.
      if (codeBlock.props.title || !codeBlock.language) {
        return;
      }
      if (codeBlock.language === "plaintext") {
        return;
      }
      codeBlock.props.title = languageNames.get(codeBlock.language) ?? codeBlock.language;
    },
  },
});

// The Expressive Code options the site renders its code
// blocks with, shared by the pipeline (lib/pipeline/markdown.ts)
// and the build step that writes out Expressive Code's own
// JavaScript modules (scripts/write-expressive-code-modules.ts).
export const expressiveCodeBaseOptions: RehypeExpressiveCodeOptions = {
  themes: ["github-light"],
  // The code background is GitHub's code block grey instead
  // of the theme's white, so a block reads as a block on
  // the page.
  styleOverrides: {
    codeBackground: "#f6f8fa",
    frames: { editorBackground: "#f6f8fa" },
  },
  // Code is preserved as written: Expressive Code's own
  // default replaces tabs with spaces.
  tabWidth: 0,
  // A block in a language Shiki does not know falls back
  // to plain text by design — the wiki's authors write
  // whatever languages they write — so the warning that
  // comes with the fallback is not news and is not logged.
  logger: { warn: () => {} },
  plugins: [languageTitle],
};

// The options the pipeline renders with. Expressive Code's
// own JavaScript modules are not emitted into each page:
// a page reached by the shell's in-place navigation cannot
// run the scripts its document carries. The shell loads the
// modules once instead, from the asset the build writes
// (see scripts/write-expressive-code-modules.ts), and they
// work on every page from there.
export const expressiveCodeOptions: RehypeExpressiveCodeOptions = {
  ...expressiveCodeBaseOptions,
  customCreateRenderer: async (options) => {
    const renderer = await createRenderer(options);
    return { ...renderer, jsModules: [] };
  },
};
