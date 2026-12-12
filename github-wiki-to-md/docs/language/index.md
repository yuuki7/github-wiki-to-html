[@wikinder/github-wiki](../index.md) / language

# language

Language codes: detecting a page body's language and normalizing a code to the site's directory
form. Chinese is "zh" (Simplified, the default) or "zh-hant" (Traditional): region codes decide
directly, otherwise script-only characters are counted. Detection is a writing-system heuristic
behind one type, replaceable later.

## Type Aliases

| Type Alias | Description |
| ------ | ------ |
| [LanguageDetector](type-aliases/LanguageDetector.md) | Names a text's language code. A placeholder today, for a local or cloud LLM later. |

## Variables

| Variable | Description |
| ------ | ------ |
| [detectLanguage](variables/detectLanguage.md) | The placeholder language detector: writing systems only. |

## Functions

| Function | Description |
| ------ | ------ |
| [chineseVariant](functions/chineseVariant.md) | Which Chinese script a code names. |
| [normalizeLanguage](functions/normalizeLanguage.md) | A language code in the site's directory form. |
