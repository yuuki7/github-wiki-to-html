import assert from "node:assert/strict";
import { test } from "vitest";
import { mathJaxConfig } from "../../src/mathjax-config.ts";

// The MathJax configuration the shell puts on window.MathJax
// before it loads the library: the contract the typesetting
// test exercises in a browser, stated here as data.

test("the configuration states the site's mathematics contract", () => {
  // The shell typesets each page itself, after hydration;
  // MathJax must not race it.
  assert.equal(mathJaxConfig.startup.typeset, false);
  assert.deepEqual(mathJaxConfig.loader.load, ["input/tex", "output/chtml"]);
  // Authors write $...$ as well as the default \(...\);
  // the code form $`...`$ is the render action's work.
  assert.deepEqual(mathJaxConfig.tex.inlineMath, [
    ["\\(", "\\)"],
    ["$", "$"],
  ]);
  // The Euler font: a requirement, stated once here.
  assert.deepEqual(mathJaxConfig.output.fontExtensions, ["mathjax-euler"]);
  assert.ok(
    "findCodeMath" in mathJaxConfig.options.renderActions,
    "the code-math render action is registered",
  );
});
