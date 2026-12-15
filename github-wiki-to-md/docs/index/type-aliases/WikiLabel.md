[@wikinder/github-wiki](../../index.md) / [index](../index.md) / WikiLabel

# Type Alias: WikiLabel

```ts
type WikiLabel = string;
```

Defined in: [github-wiki-to-md/lib/meta/row.ts:14](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/meta/row.ts#L14)

A META.md label: whatever an editor wrote, opaque here. Only
unlisted and unpublished mean anything downstream; every other
value passes through untouched, and none of them is an error.
