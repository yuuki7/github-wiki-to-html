[@wikinder/github-wiki](../../index.md) / wiki/routes

# wiki/routes

The language matrix of the build and the link routes it gives each
language, with the checks that refuse an incomplete or ambiguous one.

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [VersionMap](type-aliases/VersionMap.md) | Which languages each page exists in: slug to language, true for a translation. |

## Functions

| Function | Description |
| ------ | ------ |
| [activeLanguages](functions/activeLanguages.md) | Every language with output. |
| [routesByLanguage](functions/routesByLanguage.md) | The link routes of every emitted language. |
| [verifyNoLanguageCollisions](functions/verifyNoLanguageCollisions.md) | Refuses a page or alias slug that names an emitted language. |
| [verifyTranslationCompleteness](functions/verifyTranslationCompleteness.md) | Refuses a missing version in a declared language. |
| [versionMap](functions/versionMap.md) | Which languages each page exists in. |
