[@wikinder/github-wiki](../../../index.md) / [wiki/outputs](../index.md) / redirectFrontMatter

# Function: redirectFrontMatter()

```ts
function redirectFrontMatter(host, row): string;
```

Defined in: github-wiki-to-md/lib/wiki/outputs.ts:18

A redirect row's front matter.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `host` | `Pick`\<[`OutputHost`](../../output-host/interfaces/OutputHost.md), `"supportedLanguages"`\> | The wiki. |
| `row` | [`MetaRow`](../../../meta/row/interfaces/MetaRow.md) | The redirect row. |

## Returns

`string`

The YAML block, the opening `---` included.
