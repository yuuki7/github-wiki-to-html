import assert from "node:assert/strict";
import { test } from "vitest";
import { buildLinkIndex, render } from "../../lib/markdown/index.ts";

test("a wikilink outside raw HTML becomes a Markdown link", () => {
  assert.equal(
    render("body [[Bear-arithmetic]] end"),
    "body [Bear-arithmetic](/Bear-arithmetic) end",
  );
});

test("a wikilink inside an HTML block becomes an HTML anchor", () => {
  const output = render("<td>Founder of [[bear]]</td>\n");
  assert.match(output, /<a href="\/bear">bear<\/a>/u);
});

test("a bare image reference becomes a Markdown image", () => {
  assert.match(render("![[kuma.png]]"), /!\[kuma\]\(kuma\.png\)/u);
});

test("pipe images read the left part as the path and the right as the caption", () => {
  assert.match(render("[[kuma.png|caption here]]"), /!\[caption here\]\(kuma\.png\)/u);
});

test("images inside raw HTML become HTML images", () => {
  assert.match(render("<td>![[kuma.png]]</td>\n"), /<img src="kuma\.png" alt="kuma">/u);
});

test("wikilinks at the end of an HTML block are rewritten", () => {
  assert.match(render("<div>\nSee [[Foo]]\n"), /<a href="\/Foo">Foo<\/a>/u);
  assert.match(render("<div>\nSee [[Foo]]"), /<a href="\/Foo">Foo<\/a>/u);
});

test("comments, script bodies and attributes are never rewritten", () => {
  const comment = render("<!-- keep [[keep]] -->\n[[Link]]\n");
  assert.match(comment, /<!-- keep \[\[keep\]\] -->/u);
  assert.match(comment, /\[Link\]\(\/Link\)/u);

  const script = render("<script>\nvar x = '[[keep]]';\n</script>\n[[Link]]\n");
  assert.match(script, /var x = '\[\[keep\]\]';/u);
  assert.match(script, /\[Link\]\(\/Link\)/u);

  const attribute = render('<a href="[[keep]]">text [[Link]]</a>\n');
  assert.match(attribute, /href="\[\[keep\]\]"/u);
  assert.match(attribute, /\[Link\]\(\/Link\)/u);
});

test("the .md suffix is stripped before the anchor is kept", () => {
  assert.match(render("[[Foo.md#anchor]]"), /\[Foo\.md#anchor\]\(\/Foo#anchor\)/u);
});

test("a <details> spanning several HTML blocks stays one element", () => {
  const source = "<details>\n<summary>[show]</summary>\n\nBody [[Bear]] text\n\n</details>\n";
  assert.equal(
    render(source),
    "<details>\n<summary>[show]</summary>\n\nBody [Bear](/Bear) text\n\n</details>\n",
  );
});

test("an element opened in one block and closed in a later one is rewritten", () => {
  const output = render("<details>\n<summary>About [[bear]]</summary>\n\ntext\n\n</details>\n");
  assert.match(output, /<summary>About <a href="\/bear">bear<\/a><\/summary>/u);
  assert.equal(output.match(/<\/details>/gu)?.length, 1);
});

test("gap markers never leak, whatever the blocks hold", () => {
  const output = render('<div>\n<span title="abc\n\ntext\n\n<p>hi [[Link]]</p>\n');
  assert.ok(!output.includes("wikinder-gap"));
  assert.match(output, /<a href="\/Link">Link<\/a>/u);
});

test("page targets are canonicalized against the link index", () => {
  const index = buildLinkIndex(["My-Page", "Bear-Arithmetic"], ["kuma.png"]);
  assert.match(render("[[my page]]", { getLinkIndex: index }), /\[my page\]\(\/My-Page\)/u);
  assert.match(render("[[BEAR-ARITHMETIC]]", { getLinkIndex: index }), /\(\/Bear-Arithmetic\)/u);
  assert.match(render("[[label|my-page]]", { getLinkIndex: index }), /\[label\]\(\/My-Page\)/u);
});

test("an unmatched target keeps its written form", () => {
  const index = buildLinkIndex(["My-Page"], []);
  assert.match(
    render("[[Missing Page]]", { getLinkIndex: index }),
    /\[Missing Page\]\(\/Missing-Page\)/u,
  );
});

test("image targets are canonicalized against the file index", () => {
  const index = buildLinkIndex([], ["Kuma.png"]);
  assert.match(render("![[kuma.png]]", { getLinkIndex: index }), /\(Kuma\.png\)/u);
});

test("anchors inside HTML blocks are canonicalized too", () => {
  const index = buildLinkIndex(["Bear"], []);
  assert.match(
    render("<td>Founder of [[bear]]</td>\n", { getLinkIndex: index }),
    /<a href="\/Bear">bear<\/a>/u,
  );
});

test("routes give a link its language prefix", () => {
  const routes = new Map([
    ["Bear", "/ja"],
    ["Home", ""],
  ]);
  assert.equal(render("[[Bear]] [[Home]]", { routes }), "[Bear](/ja/Bear) [Home](/Home)");
});

test("a bang before a page link stays literal text, escaped for Markdown", () => {
  const index = buildLinkIndex(["Yuuki"], []);
  const output = render("![[yuuki]]", { getLinkIndex: index });
  assert.equal(output, "\\![yuuki](/Yuuki)");
});

test("a bang before a page anchor in HTML stays text", () => {
  assert.match(render("<td>![[bear]]</td>\n"), /!<a href="\/bear">bear<\/a>/u);
});

test("only the first two pipe segments count", () => {
  assert.equal(render("[[a|b|c]]"), "[a](/b)");
  assert.match(render("[[kuma.png|cap|extra]]"), /!\[cap\]\(kuma\.png\)/u);
});

test("a trailing empty pipe segment leaves an ordinary link", () => {
  assert.match(render("[[Other|]]"), /\[Other\]\(\/Other\)/u);
});

test("[[_TOC_]] and [[__TOC__]] pass through verbatim", () => {
  assert.equal(render("[[_TOC_]]"), "[[_TOC_]]");
  assert.equal(render("[[__TOC__]]"), "[[__TOC__]]");
  assert.match(render("<p>[[_TOC_]]</p>\n"), /\[\[_TOC_\]\]/u);
});

test("a long label still converts", () => {
  const label = "x".repeat(450);
  assert.match(render(`[[${label}|Page]]`), /\]\(\/Page\)/u);
});

test("a destination is angle-bracketed only when it must be", () => {
  // A plain URL reads best bare.
  assert.equal(render("[[Bear]]"), "[Bear](/Bear)");
  // Balanced parentheses are legal in a bare destination.
  assert.equal(render("[[Foo (bar)]]"), "[Foo (bar)](/Foo-(bar))");
  // An unbalanced one is not: the angle form keeps the link whole.
  assert.equal(render("[[Foo (bar]]"), "[Foo (bar](</Foo-(bar>)");
});

test("math is normalized to the forms GitHub reads", () => {
  // Code math is unwrapped to the portable inline form.
  assert.equal(render("$`x^2`$"), "$x^2$");
  // A math code block is display math.
  assert.equal(render("```math\nx^2\n```"), "$$x^2$$");
  // The canonical dollar forms stay as written.
  assert.equal(render("Inline $x$ math."), "Inline $x$ math.");
  assert.equal(render("Display $$x$$ math."), "Display $$x$$ math.");
  // Not math to GitHub, so not touched.
  assert.equal(render("A \\(x\\) stays text."), "A \\(x\\) stays text.");
});

test("a destination with angle brackets is percent-encoded, never angle-wrapped raw", () => {
  // Inside <...> a ">" ends the destination downstream and splits the link.
  assert.equal(render("[[label|https://example.com/a>b]]"), "[label](https://example.com/a%3Eb)");
  assert.equal(render("![[https://example.com/a>b.png]]"), "![a>b](https://example.com/a%3Eb.png)");
});

test("a destination ending in a backslash does not escape the closing paren", () => {
  assert.equal(render("[[label|https://example.com/a\\]]"), "[label](https://example.com/a%5C)");
});

test("a destination with spaces is percent-encoded", () => {
  assert.equal(render("[[my pic.png|cap]]"), "![cap](my%20pic.png)");
});
