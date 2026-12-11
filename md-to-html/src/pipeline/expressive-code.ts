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

// Title untitled code blocks with their language, through the frame title
// display.
const languageTitle = definePlugin({
  name: "Language title",
  hooks: {
    // Runs after the frames plugin extracts any title, so only untitled
    // blocks get the language.
    preprocessCode: ({ codeBlock }) => {
      if (codeBlock.props.title || !codeBlock.language) {
        return;
      }
      // Plain text blocks have no language worth showing.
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
  // GitHub's code grey for code and editor backgrounds, instead of the
  // theme's white.
  styleOverrides: {
    codeBackground: "#f6f8fa",
    frames: { editorBackground: "#f6f8fa" },
  },
  // Code is preserved as written: Expressive Code's own
  // default replaces tabs with spaces.
  tabWidth: 0,
  // Unknown languages fall back to plain text by design; that warning is
  // expected, so warn logging is off entirely.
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
