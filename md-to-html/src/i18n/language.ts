type SupportedLanguage = "ar" | "de" | "en" | "ja" | "zh" | "zh-hant";

const RTL_BASE_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

// Direction by base language subtag, so regional variants follow their
// language.
export const getTextDirection = (language: string): "rtl" | "ltr" =>
  RTL_BASE_LANGUAGES.has(language.split("-")[0] ?? "") ? "rtl" : "ltr";

// Loose language-tag check: anything Intl.DisplayNames can name counts,
// including regional tags.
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

// Own-language name for the switcher; unknown codes display as themselves.
export const languageName = (language: string): string => LANGUAGE_NAMES[language] ?? language;

// Language names inside another language's sentence; unknown pairs fall
// back to the target's own name. German forms are declined for the
// translation notice's "Aus dem ..." only.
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

export const languageNameIn = (language: string, target: string): string =>
  LANGUAGE_NAMES_IN[language]?.[target] ?? languageName(target);

// Nominative names for the edit link's parenthetical only; other languages
// reuse the forms above, German needs its own row because those are
// declined. Unknown pairs fall back through them to the own name.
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

export const languageNameInNominative = (language: string, target: string): string =>
  LANGUAGE_NAMES_NOMINATIVE[language]?.[target] ?? languageNameIn(language, target);
