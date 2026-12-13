[@wikinder/github-wiki](../../../index.md) / [wiki/pages](../index.md) / getRootEntries

# Function: getRootEntries()

```ts
function getRootEntries(history): TreeEntry[];
```

Defined in: github-wiki-to-md/lib/wiki/pages.ts:45

Root entries that may be pages or assets.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `history` | [`History`](../../../git/classes/History.md) | The repository. |

## Returns

`TreeEntry`[]

The entries, subtrees and dotfiles left out.
