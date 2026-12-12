[@wikinder/github-wiki](../../index.md) / history/support

# history/support

The history's shared pieces: the commit types, the es-git iterator
drain, and the time and text normalizations.

## Interfaces

| Interface | Description |
| ------ | ------ |
| [CommitBounds](interfaces/CommitBounds.md) | The earliest and latest commits touching one page: its creation and last modification. |
| [CommitInfo](interfaces/CommitInfo.md) | - |
| [HistoryIndex](interfaces/HistoryIndex.md) | - |

## Variables

| Variable | Description |
| ------ | ------ |
| [commitIsoTime](variables/commitIsoTime.md) | A commit time at the front matter's precision: ISO 8601, UTC, seconds. |

## Functions

| Function | Description |
| ------ | ------ |
| [drain](functions/drain.md) | An es-git iterator (no Symbol.iterator) as an array. |
| [normalizeText](functions/normalizeText.md) | CRLF and CR line endings as LF. |
| [warnUnlinkedRename](functions/warnUnlinkedRename.md) | Warns when a commit deletes and adds .md files no rename could link. |
