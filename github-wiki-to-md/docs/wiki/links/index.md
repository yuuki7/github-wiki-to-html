[@wikinder/github-wiki](../../index.md) / wiki/links

# wiki/links

Re-routing a translated page's links: its body is GFM translated from the
original's, so its internal links still name the original's language. Each
is rewritten to the version the translation's language serves, and nothing
else in the document is touched.

## Functions

| Function | Description |
| ------ | ------ |
| [reroutedHref](functions/reroutedHref.md) | One URL in the translation's language: the prefix its routes give the page, then the escaped slug. URLs that are not page links are left as written. |
| [rerouteLinks](functions/rerouteLinks.md) | Re-routes every internal Markdown link of a translated body, leaving all other bytes (code, HTML, spacing) as written. Raw HTML anchors are not rerouted: a partial HTML node cannot be parsed back without changing it. |
