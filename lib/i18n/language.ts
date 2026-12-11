// Language identity: what a language code is, how a language is
// named (in itself and inside another language's sentence), and
// which writing direction it runs in.

type SupportedLanguage = "ar" | "de" | "en" | "ja" | "zh" | "zh-hant";

const RTL_BASE_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

// The writing direction of a language: right-to-left for Arabic and
// its RTL peers, left-to-right for everything else.
export const directionFor = (language: string): "rtl" | "ltr" =>
  RTL_BASE_LANGUAGES.has(language.split("-")[0] ?? "") ? "rtl" : "ltr";

// Whether a value is a language code at all. The platform's
// language data (Intl.DisplayNames, following ISO 639) is the
// judge: a value it can only echo back, or cannot parse, is
// not a code. Language tags built on ISO codes, such as the
// site's own "zh-hant", pass.
const languageDisplayNames = new Intl.DisplayNames(["en"], {
  type: "language",
});
export const isLanguageCode = (language: string): boolean => {
  try {
    return languageDisplayNames.of(language) !== language;
  } catch {
    return false;
  }
};

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  zh: "简体中文",
  "zh-hant": "繁體中文",
  ar: "العربية",
  ja: "日本語",
  de: "Deutsch",
} satisfies Record<SupportedLanguage, string>;

// A language's own name for itself, for the language switcher.
export const languageName = (language: string): string => LANGUAGE_NAMES[language] ?? language;

// Language names as written in another language, for sentences
// that name a language inside a text in a different one. The
// German forms are the declined names its notice sentence needs.
const LANGUAGE_NAMES_IN: Record<string, Record<string, string>> = {
  en: {
    en: "English",
    zh: "Simplified Chinese",
    "zh-hant": "Traditional Chinese",
    ar: "Arabic",
    ja: "Japanese",
    de: "German",
  },
  ja: {
    en: "英語",
    zh: "中国語（簡体字）",
    "zh-hant": "中国語（繁体字）",
    ar: "アラビア語",
    ja: "日本語",
    de: "ドイツ語",
  },
  de: {
    en: "Englischen",
    zh: "Chinesischen (vereinfacht)",
    "zh-hant": "Chinesischen (traditionell)",
    ar: "Arabischen",
    ja: "Japanischen",
    de: "Deutschen",
  },
  zh: {
    en: "英语",
    zh: "简体中文",
    "zh-hant": "繁体中文",
    ar: "阿拉伯语",
    ja: "日语",
    de: "德语",
  },
  "zh-hant": {
    en: "英語",
    zh: "簡體中文",
    "zh-hant": "繁體中文",
    ar: "阿拉伯語",
    ja: "日語",
    de: "德語",
  },
  ar: {
    en: "الإنجليزية",
    zh: "الصينية المبسطة",
    "zh-hant": "الصينية التقليدية",
    ar: "العربية",
    ja: "اليابانية",
    de: "الألمانية",
  },
} satisfies Record<SupportedLanguage, Record<SupportedLanguage, string>>;

// The name of the target language as written in the given
// language, falling back to the target's own name for itself.
export const languageNameIn = (language: string, target: string): string =>
  LANGUAGE_NAMES_IN[language]?.[target] ?? languageName(target);

// Language names in the nominative, for the parenthetical in the
// edit link that names a translation's original language. Most
// languages use the LANGUAGE_NAMES_IN forms as they are; German's
// forms there are declined for its notice sentence, so German has
// its own row here.
const LANGUAGE_NAMES_NOMINATIVE: Record<string, Record<string, string>> = {
  de: {
    en: "Englisch",
    zh: "Chinesisch (vereinfacht)",
    "zh-hant": "Chinesisch (traditionell)",
    ar: "Arabisch",
    ja: "Japanisch",
    de: "Deutsch",
  },
};

// The name of the target language in the nominative, as written
// in the given language.
export const languageNameInNominative = (language: string, target: string): string =>
  LANGUAGE_NAMES_NOMINATIVE[language]?.[target] ?? languageNameIn(language, target);
