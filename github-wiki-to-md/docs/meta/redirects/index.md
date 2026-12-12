[@wikinder/github-wiki](../../index.md) / meta/redirects

# meta/redirects

The redirect rows' upkeep: renames absorbed as redirects, chains
flattened, and rows that would shadow a page pruned.

## Functions

| Function | Description |
| ------ | ------ |
| [absorbRenames](functions/absorbRenames.md) | Turns names a page was renamed away from into redirect rows for it (language: the page's current one), retargeting redirects whose target was renamed away. |
| [pruneCollidingAliases](functions/pruneCollidingAliases.md) | Drops redirect rows that would shadow a page or point at themselves. |
| [resolveRedirectRows](functions/resolveRedirectRows.md) | Flattens every redirect row onto the article it ultimately names. |
