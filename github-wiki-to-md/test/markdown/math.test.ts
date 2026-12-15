// The math normalization at the pipeline's boundary: what GitHub treats as
// math is written in the forms MathJax reads, nothing else is touched, and
// each form and refusal has its own case (a wrong one corrupts silently).

import assert from "node:assert/strict";
import { test } from "vitest";
import { render } from "../../lib/markdown/index.ts";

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

test("multi-line code math stays inline, its whitespace eaten", () => {
  // Only the whitespace the delimiters cannot have goes: a newline right
  // after the opening dollar would stop it being math at all.
  assert.equal(render("$`a\nb`$"), "$a\nb$");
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

test("multi-line code math keeps its own lines and backslashes", () => {
  const source = "$`\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}`$";
  assert.equal(render(source), "$\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}$");
});

test("a display math block is untouched, lines and backslashes included", () => {
  const display = "$$\n\\begin{aligned}\na &= b \\\\\n\\end{aligned}\n$$";
  assert.equal(render(display), display);
});

test("normalizing a multi-line code math twice changes nothing more", () => {
  const once = render("$`a\nb`$");
  assert.equal(render(once), once);
});

test("an entity dollar is not a code-math delimiter, on either side", () => {
  // The decoded text ends or starts with "$", but the source holds an
  // entity: cutting at the decoded offset would sever it.
  assert.equal(render("$`x`&#36;"), "$`x`&#36;");
  assert.equal(render("&#36;`x`$"), "&#36;`x`$");
  assert.equal(render("$`x`&#x24;"), "$`x`&#x24;");
});

test("an escaped dollar is not a code-math delimiter", () => {
  assert.equal(render("\\$`x`$"), "\\$`x`$");
  assert.equal(render("$`x`\\$"), "$`x`\\$");
  // An escaped backslash before the dollar leaves it a delimiter.
  assert.equal(render("\\\\$`x`$"), "\\\\$x$");
});

test("a multi-line math block in a list keeps its lines in the item", () => {
  const source = "- item\n\n  ```math\n  a \\\\\n  b\n  ```\n\n- next";
  assert.equal(render(source), "- item\n\n  $$a \\\\\n  b$$\n\n- next");
});

test("a multi-line math block in a quote keeps its lines in the quote", () => {
  const source = "> ```math\n> a \\\\\n> b\n> ```\n>\n> after";
  assert.equal(render(source), "> $$a \\\\\n> b$$\n>\n> after");
});

test("a math block with meta is left verbatim, meta and all", () => {
  const source = "```math title\nx^2\n```";
  assert.equal(render(source), source);
});

test("a math block whose content is dollars is left verbatim", () => {
  assert.equal(render("```math\n$$\n```"), "```math\n$$\n```");
  assert.equal(render("```math\n$x$\n```"), "```math\n$x$\n```");
});
