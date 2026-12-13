[@wikinder/github-wiki](../../index.md) / markdown/math

# markdown/math

Writing math in the forms GitHub reads, and only when it can be written so:
the delimiters must pair, so the content is trimmed and must hold no dollar.

## Functions

| Function | Description |
| ------ | ------ |
| [displayMath](functions/displayMath.md) | A block's content as display math (no inner dollar, non-empty), or null. |
| [dollarMath](functions/dollarMath.md) | Content as inline dollar math: trimmed (or the delimiters would not pair), and with no inner dollar. The content itself is never read or rewritten. |
