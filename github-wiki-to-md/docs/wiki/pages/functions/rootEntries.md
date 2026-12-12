[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / rootEntries

# Function: rootEntries()

```ts
function rootEntries(history): TreeEntry[];
```

Defined in: github-wiki-to-md/lib/wiki/pages.ts:44

Root entries that may be pages or assets.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `history` | [`History`](../../../history/classes/History.md) | The repository. |

## Returns

`TreeEntry`[]

The entries, subtrees and dotfiles left out.
