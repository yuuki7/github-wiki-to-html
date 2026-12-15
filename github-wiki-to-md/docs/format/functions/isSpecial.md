[@wikinder/github-wiki](../../index.md) / [format](../index.md) / isSpecial

# Function: isSpecial()

```ts
function isSpecial(slug): slug is "Home" | "_Header" | "_Footer" | "_Sidebar";
```

Defined in: [github-wiki-to-md/lib/special.ts:20](https://github.com/yuuki7/github-wiki-to-html/blob/main/github-wiki-to-md/lib/special.ts#L20)

Whether a slug names one of the platform's special pages.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `slug` | `string` | The page slug. |

## Returns

slug is "Home" \| "\_Header" \| "\_Footer" \| "\_Sidebar"

True for Home, _Header, _Footer or _Sidebar.
