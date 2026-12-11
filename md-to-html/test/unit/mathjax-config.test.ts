import assert from "node:assert/strict";
import { test } from "vitest";
import { mathJaxConfig } from "../../src/mathjax-config.ts";

// The MathJax configuration the typesetting component puts on
// window.MathJax before loading the library: the contract the browser
// test exercises, stated here as data.

test("the configuration states the site's mathematics contract", () => {
  // The component typesets each page itself, after hydration;
  // MathJax must not race it.
  assert.equal(mathJaxConfig.startup.typeset, false);
  assert.deepEqual(mathJaxConfig.loader.load, ["input/tex", "output/chtml"]);
  assert.deepEqual(mathJaxConfig.tex.inlineMath, [
    ["\\(", "\\)"],
    ["$", "$"],
  ]);
  assert.deepEqual(mathJaxConfig.output.fontExtensions, ["mathjax-euler"]);
  assert.ok(
    "findCodeMath" in mathJaxConfig.options.renderActions,
    "the code-math render action is registered",
  );
});
