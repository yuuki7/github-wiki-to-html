import { createInstance } from "i18next";
import site from "../../data/site.json" with { type: "json" };
import type { AiStrings, SiteConfig } from "./types.ts";

// The languages the site is published in, as a type. This is the
// type-level copy of site.json's language list: the name and
// string tables below are checked against it, so a language
// missing from a table fails type checking instead of falling
// back silently at run time.
export type SupportedLanguage = "ar" | "de" | "en" | "ja" | "zh" | "zh-hant";

// The site's languages, from the hand-maintained site metadata. The
// default language is the one the original special pages belong to;
// every other language exists once pages are translated into it.
// The metadata is required: a missing or empty value fails the
// build here instead of letting the site fall back to an invented
// language list.
if (typeof site.language !== "string" || site.language === "") {
  throw new Error("site.json: 'language' must be a non-empty string");
}
export const defaultLanguage: string = site.language;
// In ASCII order of their codes, the order languages are listed
// in everywhere on the site.
if (
  !Array.isArray(site.languages) ||
  site.languages.length === 0 ||
  site.languages.some((code) => typeof code !== "string" || code === "")
) {
  throw new Error(
    "site.json: 'languages' must be a non-empty array of non-empty strings",
  );
}
if (!site.languages.includes(defaultLanguage)) {
  throw new Error("site.json: 'languages' does not include the site language");
}
export const supportedLanguages: string[] = [...site.languages].sort();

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
  contents: string;
  close: string;
  aiSummarize: string;
  aiLoading: string;
  aiSend: string;
  aiUnsupported: string;
  aiError: string;
  aiMessage: string;
}

// The interface strings, as i18next resources: the lookup,
// the fallback to the default language, and the interpolation
// in the two strings that name a language are the library's,
// and this module only keeps the tables and the typed shape
// the rest of the site reads.
const resources: Record<string, { translation: Record<string, string> }> = {
  en: {
    translation: {
      editPage: "Edit this page",
      editPageFrom: "Edit this page ({{name}})",
      byline: "by",
      translationNotice: "Translated from {{name}}",
      originalArticle: "Show original",
      redirect: "Redirect",
      contents: "Contents",
      close: "Close",
      aiSummarize: "Summarize this article",
      aiLoading: "Loading the model…",
      aiSend: "Send",
      aiUnsupported:
        "This browser does not support WebGPU, so the assistant cannot run.",
      aiError: "Something went wrong. Please try again.",
      aiMessage: "Message",
    },
  },
  ja: {
    translation: {
      editPage: "このページを編集",
      editPageFrom: "このページを編集（{{name}}）",
      byline: "著者",
      translationNotice: "{{name}}からの翻訳",
      originalArticle: "原文を表示",
      redirect: "リダイレクト",
      contents: "目次",
      close: "閉じる",
      aiSummarize: "この記事を要約",
      aiLoading: "モデルを読み込んでいます…",
      aiSend: "送信",
      aiUnsupported:
        "このブラウザはWebGPUに対応していないため、AIアシスタントは動作しません。",
      aiError: "問題が発生しました。もう一度お試しください。",
      aiMessage: "メッセージ",
    },
  },
  de: {
    translation: {
      editPage: "Diese Seite bearbeiten",
      editPageFrom: "Diese Seite bearbeiten ({{name}})",
      byline: "von",
      translationNotice: "Aus dem {{name}} übersetzt",
      originalArticle: "Original anzeigen",
      redirect: "Weiterleitung",
      contents: "Inhalt",
      close: "Schließen",
      aiSummarize: "Diesen Artikel zusammenfassen",
      aiLoading: "Das Modell wird geladen…",
      aiSend: "Senden",
      aiUnsupported:
        "Dieser Browser unterstützt kein WebGPU, daher kann der Assistent nicht laufen.",
      aiError: "Etwas ist schiefgegangen. Bitte versuchen Sie es erneut.",
      aiMessage: "Nachricht",
    },
  },
  zh: {
    translation: {
      editPage: "编辑此页",
      editPageFrom: "编辑此页（{{name}}）",
      byline: "作者",
      translationNotice: "译自{{name}}",
      originalArticle: "查看原文",
      redirect: "重定向",
      contents: "目录",
      close: "关闭",
      aiSummarize: "总结这篇文章",
      aiLoading: "正在加载模型…",
      aiSend: "发送",
      aiUnsupported: "此浏览器不支持 WebGPU，因此助手无法运行。",
      aiError: "出现问题。请再试一次。",
      aiMessage: "消息",
    },
  },
  "zh-hant": {
    translation: {
      editPage: "編輯此頁",
      editPageFrom: "編輯此頁（{{name}}）",
      byline: "作者",
      translationNotice: "譯自{{name}}",
      originalArticle: "查看原文",
      redirect: "重新導向",
      contents: "目錄",
      close: "關閉",
      aiSummarize: "總結這篇文章",
      aiLoading: "正在載入模型…",
      aiSend: "傳送",
      aiUnsupported: "此瀏覽器不支援 WebGPU，因此助手無法運行。",
      aiError: "出現問題。請再試一次。",
      aiMessage: "訊息",
    },
  },
  ar: {
    translation: {
      editPage: "حرر هذه الصفحة",
      editPageFrom: "حرر هذه الصفحة ({{name}})",
      byline: "بقلم",
      translationNotice: "مترجم من {{name}}",
      originalArticle: "عرض الأصل",
      redirect: "إعادة التوجيه",
      contents: "المحتويات",
      close: "إغلاق",
      aiSummarize: "لخّص هذه المقالة",
      aiLoading: "جارٍ تحميل النموذج…",
      aiSend: "إرسال",
      aiUnsupported: "هذا المتصفح لا يدعم WebGPU، لذا لا يمكن للمساعد أن يعمل.",
      aiError: "حدث خطأ ما. حاول مرة أخرى.",
      aiMessage: "رسالة",
    },
  },
};

const i18n = createInstance();
void i18n.init({
  resources,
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
    contents: t("contents"),
    close: t("close"),
    aiSummarize: t("aiSummarize"),
    aiLoading: t("aiLoading"),
    aiSend: t("aiSend"),
    aiUnsupported: t("aiUnsupported"),
    aiError: t("aiError"),
    aiMessage: t("aiMessage"),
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
  };
}

// The URL of one page in one language. An original page lives at
// the site root; a translation lives under its language.
// Escapes a slug for use in a URL path. This is the one
// spelling of a page path, used everywhere a page is
// linked — bodies, templates, canonical URLs and the
// sitemap alike: exactly encodeURIComponent, which
// percent-encodes the path's UTF-8 bytes, leaving
// A-Z a-z 0-9 and - _ . ! ~ * ' ( ) as they are. The
// converter's Tags.escape_url_path implements the same
// rule; the two must agree, or one page ends up with two
// different URLs.
export function escapeUrlPath(path: string): string {
  return encodeURIComponent(path);
}

export function pageHref(
  language: string,
  slug: string,
  translation = false,
): string {
  return translation
    ? `/${language}/${escapeUrlPath(slug)}`
    : `/${escapeUrlPath(slug)}`;
}

// The site's canonical base URL, without a trailing slash, from
// the site metadata. The value is required: canonical links and
// the sitemap are built from it, and an empty base would produce
// wrong URLs silently.
if (typeof site.url !== "string" || site.url === "") {
  throw new Error("site.json: 'url' must be a non-empty string");
}
export const siteUrl: string = site.url;

// A root-relative href as the absolute URL it is served at, for
// the places that require absolute URLs: canonical links,
// hreflang links, Open Graph tags and the sitemap.
export function absoluteUrl(href: string): string {
  return href === "/" ? siteUrl : `${siteUrl}${href}`;
}

// The URL of a language's home page: the site root for the default
// language, the language's code for every other language. The site
// is built as files (one HTML file per page), so the other
// languages' homes are `/ja`, not `/ja/`.
export function homeHref(language: string): string {
  return language === defaultLanguage ? "/" : `/${language}`;
}
