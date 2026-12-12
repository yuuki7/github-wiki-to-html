[**@wikinder/github-wiki**](../index.md)

***

[@wikinder/github-wiki](../index.md) / language

# language

Language codes: detecting a page body's language and normalizing a code to the site's directory
form. Chinese is "zh" (Simplified, the default) or "zh-hant" (Traditional): region codes decide
directly, otherwise script-only characters are counted. Detection is a writing-system heuristic
behind one type, replaceable later.

## Type Aliases

- [LanguageDetector](type-aliases/LanguageDetector.md)

## Variables

- [detectLanguage](variables/detectLanguage.md)

## Functions

- [chineseVariant](functions/chineseVariant.md)
- [normalizeLanguage](functions/normalizeLanguage.md)
