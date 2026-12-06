import { createInstance } from "i18next";
import type { AiStrings, SiteConfig } from "../types.ts";
import { uiResources } from "./ui-translations.ts";
import { defaultLanguage } from "../site-language.ts";

type SupportedLanguage = "ar" | "de" | "en" | "ja" | "zh" | "zh-hant";

// A page version, as the content entries carry it. Redirects
// carry no language and are not versions of a page.
export interface PageVersion {
  kind: string;
  slug: string;
  language?: string | undefined;
  translation?: boolean | undefined;
}

// The versions of pages that are missing from the given entries,
// as "Slug (language)" strings. Every original — an article not
// marked as a translation, or a special page in the default
// language — must exist in every supported language: pages link
// to every language's version unconditionally, so a missing
// version would leave dead links. The build refuses instead.
export function missingVersions(
  entries: { data: PageVersion }[],
  config: SiteConfig,
): string[] {
  const present = new Set<string>();
  const originals: { slug: string; language: string }[] = [];
  for (const entry of entries) {
    const { kind, slug, language, translation } = entry.data;
    if ((kind !== "article" && kind !== "special") || !language) continue;
    present.add(`${language}/${slug}`);
    if (
      kind === "article" ? !translation : language === config.defaultLanguage
    ) {
      originals.push({ slug, language });
    }
  }
  const missing: string[] = [];
  for (const original of originals) {
    for (const language of config.supportedLanguages) {
      if (
        language !== original.language &&
        !present.has(`${language}/${original.slug}`)
      ) {
        missing.push(`${original.slug} (${language})`);
      }
    }
  }
  return missing.sort();
}

const RTL_BASE_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

// The writing direction of a language: right-to-left for Arabic and
// its RTL peers, left-to-right for everything else.
export function directionFor(language: string): "rtl" | "ltr" {
  return RTL_BASE_LANGUAGES.has(language.split("-")[0] ?? "") ? "rtl" : "ltr";
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  zh: "简体中文",
  "zh-hant": "繁體中文",
  ar: "العربية",
  ja: "日本語",
  de: "Deutsch",
} satisfies Record<SupportedLanguage, string>;

// Whether a value is a language code at all. The platform's
// language data (Intl.DisplayNames, following ISO 639) is the
// judge: a value it can only echo back, or cannot parse, is
// not a code. Language tags built on ISO codes, such as the
// site's own "zh-hant", pass.
const languageDisplayNames = new Intl.DisplayNames(["en"], {
  type: "language",
});
export function isLanguageCode(language: string): boolean {
  try {
    return languageDisplayNames.of(language) !== language;
  } catch {
    return false;
  }
}

// A language's own name for itself, for the language switcher.
export function languageName(language: string): string {
  return LANGUAGE_NAMES[language] ?? language;
}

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
export function languageNameIn(language: string, target: string): string {
  return LANGUAGE_NAMES_IN[language]?.[target] ?? languageName(target);
}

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
export function languageNameInNominative(
  language: string,
  target: string,
): string {
  return (
    LANGUAGE_NAMES_NOMINATIVE[language]?.[target] ??
    languageNameIn(language, target)
  );
}

export interface UiStrings {
  editPage: string;
  editPageFrom: (originalLanguageName: string) => string;
  byline: string;
  translationNotice: (originalLanguageName: string) => string;
  originalArticle: string;
  redirect: string;
  notFound: string;
  contents: string;
  close: string;
  aiSummarize: string;
  aiLoading: string;
  aiSend: string;
  aiUnsupported: string;
  aiError: string;
  aiMessage: string;
  aiFloat: string;
  aiDock: string;
  aiFullscreen: string;
  aiMinimize: string;
}

// The lookup, language fallback, and interpolation are handled
// here; the localized resource tables live in ui-translations.ts.

const i18n = createInstance();
void i18n.init({
  resources: uiResources,
  fallbackLng: defaultLanguage,
  interpolation: { escapeValue: false },
});

// The interface strings in a language, falling back to the default
// language for languages without their own set.
export function uiFor(language: string): UiStrings {
  const t = i18n.getFixedT(language);
  return {
    editPage: t("editPage"),
    editPageFrom: (name) => t("editPageFrom", { name }),
    byline: t("byline"),
    translationNotice: (name) => t("translationNotice", { name }),
    originalArticle: t("originalArticle"),
    redirect: t("redirect"),
    notFound: t("notFound"),
    contents: t("contents"),
    close: t("close"),
    aiSummarize: t("aiSummarize"),
    aiLoading: t("aiLoading"),
    aiSend: t("aiSend"),
    aiUnsupported: t("aiUnsupported"),
    aiError: t("aiError"),
    aiMessage: t("aiMessage"),
    aiFloat: t("aiFloat"),
    aiDock: t("aiDock"),
    aiFullscreen: t("aiFullscreen"),
    aiMinimize: t("aiMinimize"),
  };
}

// The AI assistant's strings, in the vocabulary it uses. One
// mapping for every caller, so the shell and the pages cannot
// disagree about which UI text is which.
export function aiStringsFor(ui: UiStrings): AiStrings {
  return {
    summarize: ui.aiSummarize,
    loading: ui.aiLoading,
    send: ui.aiSend,
    unsupported: ui.aiUnsupported,
    error: ui.aiError,
    message: ui.aiMessage,
    float: ui.aiFloat,
    dock: ui.aiDock,
    fullscreen: ui.aiFullscreen,
    minimize: ui.aiMinimize,
  };
}
