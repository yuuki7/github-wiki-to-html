import {
  type RehypeExpressiveCodeOptions,
  createRenderer,
  definePlugin,
} from "rehype-expressive-code";
import { bundledLanguagesInfo } from "shiki";

// Display name of each language Shiki knows, by ID and alias (py is
// Python). Unknown languages are missing here; the title plugin below falls
// back to the ID.
const languageNames = new Map<string, string>();
for (const info of bundledLanguagesInfo) {
  languageNames.set(info.id, info.name);
  for (const alias of info.aliases ?? []) {
    languageNames.set(alias, info.name);
  }
}

// Titles every code block with its language: Expressive Code shows a frame
// title only when the block sets one, so this keeps the language visible
// through the title display it already has.
const languageTitle = definePlugin({
  name: "Language title",
  hooks: {
    // After the frames plugin has looked for a title in the meta string or a file
    // name comment: fills the language in only when neither gave one.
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

// The options code blocks render with, shared by the pipeline and by the
// build step that writes Expressive Code's own JavaScript modules.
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
  // A block in a language Shiki does not know falls back to plain text by
  // design, so the warning that comes with it is not news and is not logged.
  logger: { warn: () => {} },
  plugins: [languageTitle],
};

// The pipeline's options. Expressive Code's modules are not emitted per page:
// a page reached by in-place navigation cannot run its document's scripts.
// The shell loads them once from the build's asset instead.
export const expressiveCodeOptions: RehypeExpressiveCodeOptions = {
  ...expressiveCodeBaseOptions,
  customCreateRenderer: async (options) => {
    const renderer = await createRenderer(options);
    return { ...renderer, jsModules: [] };
  },
};
