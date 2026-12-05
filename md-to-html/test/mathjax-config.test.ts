import assert from "node:assert/strict";
import test from "node:test";

// The MathJax configuration the shell loads before the
// library: the contract the typesetting test exercises in
// a browser, stated here as data. The script writes
// window.MathJax and nothing else, so the test gives it a
// window to write to and reads back what it wrote.

interface MathJaxConfigShape {
  startup: { typeset: boolean };
  loader: { load: string[] };
  tex: { inlineMath: [string, string][] };
  output: { fontExtensions: string[] };
  options: { renderActions: Record<string, unknown> };
}

test("the configuration states the site's mathematics contract", async () => {
  const fakeWindow: { MathJax?: MathJaxConfigShape } = {};
  (globalThis as { window?: unknown }).window = fakeWindow;
  try {
    // The configuration is a classic script, not a module —
    // it must stay one, for the shell to load it as it
    // does — so it is imported by URL, untyped, and read
    // through the shape above.
    await import(
      new URL("../scripts/mathjax-config.ts", import.meta.url).href
    );
  } finally {
    delete (globalThis as { window?: unknown }).window;
  }
  const config = fakeWindow.MathJax;
  assert.ok(config, "the script wrote window.MathJax");

  // The shell typesets each page itself, after hydration;
  // MathJax must not race it.
  assert.equal(config.startup.typeset, false);
  assert.deepEqual(config.loader.load, ["input/tex", "output/chtml"]);
  // Authors write $...$ as well as the default \(...\);
  // the code form $`...`$ is the render action's work.
  assert.deepEqual(config.tex.inlineMath, [
    ["\\(", "\\)"],
    ["$", "$"],
  ]);
  // The Euler font: a requirement, stated once here.
  assert.deepEqual(config.output.fontExtensions, ["mathjax-euler"]);
  assert.ok(
    "findCodeMath" in config.options.renderActions,
    "the code-math render action is registered",
  );
});
