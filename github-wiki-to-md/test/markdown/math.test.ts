import assert from "node:assert/strict";
import { test } from "vitest";
import { render } from "../../lib/markdown/index.ts";

// The math normalization at the pipeline's boundary: what GitHub treats as
// math is written in the forms MathJax reads, nothing else is touched, and
// each form and refusal has its own case (a wrong one corrupts silently).

test("inline dollar math is kept as written", () => {
  assert.equal(render("Inline $x^2$ math."), "Inline $x^2$ math.");
  assert.equal(render("$a + b = c$"), "$a + b = c$");
});

test("display dollar math is kept as written", () => {
  assert.equal(render("Display $$x^2$$ math."), "Display $$x^2$$ math.");
});

test("code math becomes inline dollar math", () => {
  assert.equal(render("$`x^2`$"), "$x^2$");
  // The surrounding text and its spacing stay as written.
  assert.equal(render("before $`x`$ after"), "before $x$ after");
});

test("code math keeps its backslashes, inline when one line", () => {
  // The case that first exposed the bug: the backslashes inside the code
  // span must survive the normalization.
  assert.equal(
    render("$`\\begin{cases} a \\\\ b \\end{cases}`$"),
    "$\\begin{cases} a \\\\ b \\end{cases}$",
  );
});

test("multi-line code math becomes display math", () => {
  // A newline in the content: the dollar delimiters only pair as display.
  assert.equal(render("$`a\nb`$"), "$$a\nb$$");
});

test("a math code block becomes display math", () => {
  assert.equal(render("```math\nx^2\n```"), "$$x^2$$");
  assert.equal(render("```math\na \\\\ b\nc\n```"), "$$a \\\\ b\nc$$");
});

test("a code block in another language is untouched", () => {
  const source = "```ts\nconst x = $a$;\n```";
  assert.equal(render(source), source);
});

test("math that cannot be written with dollars is left verbatim", () => {
  // An inner dollar would end the math early.
  assert.equal(render("$`a $ b`$"), "$`a $ b`$");
  assert.equal(render("```math\na $ b\n```"), "```math\na $ b\n```");
  // An empty content has nothing to show.
  assert.equal(render("$``$"), "$``$");
});

test("code spans that are not math are untouched", () => {
  assert.equal(render("`x` alone stays code."), "`x` alone stays code.");
  // A code span with a dollar on one side only is not code math.
  assert.equal(render("$ `x`"), "$ `x`");
  assert.equal(render("`x` $"), "`x` $");
});

test("escaped dollars are text, not math", () => {
  assert.equal(render("\\$x\\$"), "\\$x\\$");
  assert.equal(render("It costs \\$5."), "It costs \\$5.");
});

test("backslash-delimited math is not GitHub math, so it is untouched", () => {
  assert.equal(render("A \\(x\\) stays text."), "A \\(x\\) stays text.");
  assert.equal(render("A \\[x\\] stays text."), "A \\[x\\] stays text.");
});

test("math inside a fenced block is code, never normalized", () => {
  const source = "```\n$`x`$\n```";
  assert.equal(render(source), source);
});

test("normalizing twice changes nothing more", () => {
  for (const source of ["$`x^2`$", "```math\nx^2\n```", "Inline $x$ math.", "Text."]) {
    const once = render(source);
    assert.equal(render(once), once, source);
  }
});
