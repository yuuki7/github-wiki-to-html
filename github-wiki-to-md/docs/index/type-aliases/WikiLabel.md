[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiLabel

# Type Alias: WikiLabel

```ts
type WikiLabel = string;
```

Defined in: [github-wiki-to-md/lib/meta/row.ts:14](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L14)

A META.md label: any alphanumeric/underscore word an editor attaches,
or empty for none. Only unlisted and unpublished mean anything
downstream; the rest pass through untouched.
