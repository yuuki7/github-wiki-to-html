[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / collectPages

# Function: collectPages()

```ts
function collectPages(history, ungeneratedPages): string[];
```

Defined in: github-wiki-to-md/lib/wiki/pages.ts:54

The pages this build generates.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `history` | [`History`](../../../git/classes/History.md) | The repository. |
| `ungeneratedPages` | `ReadonlySet`\<`string`\> | Pages never emitted as articles. |

## Returns

`string`[]

Sorted root Markdown page names with safe slugs.
