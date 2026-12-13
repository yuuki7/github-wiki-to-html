import { createInstance } from "i18next";
import { defaultLanguage } from "../site-language.ts";
import { uiResources } from "./ui-translations.ts";

// The strings the AI assistant needs, in its own terms. They are
// derived from UiStrings, which names the same texts in the
// site's interface vocabulary.
export interface AiStrings {
  summarize: string;
  loading: string;
  send: string;
  error: string;
  message: string;
  float: string;
  dock: string;
  fullscreen: string;
  minimize: string;
  retry: string;
  user: string;
  assistant: string;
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
  aiError: string;
  aiMessage: string;
  aiFloat: string;
  aiDock: string;
  aiFullscreen: string;
  aiMinimize: string;
  errorTitle: string;
  errorRetry: string;
  speakerUser: string;
  speakerAssistant: string;
  skipToContent: string;
}

// i18next instance; interpolation is unescaped because React escapes the
// rendered strings.
const i18n = createInstance();
void i18n.init({
  resources: uiResources,
  fallbackLng: defaultLanguage,
  interpolation: { escapeValue: false },
});

// UI strings for a language, falling back per key to the default
// language.
export const getUiStrings = (language: string): UiStrings => {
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
    aiError: t("aiError"),
    aiMessage: t("aiMessage"),
    aiFloat: t("aiFloat"),
    aiDock: t("aiDock"),
    aiFullscreen: t("aiFullscreen"),
    aiMinimize: t("aiMinimize"),
    errorTitle: t("errorTitle"),
    errorRetry: t("errorRetry"),
    speakerUser: t("speakerUser"),
    speakerAssistant: t("speakerAssistant"),
    skipToContent: t("skipToContent"),
  };
};

// The AI assistant's strings, mapped once from the UI vocabulary.
export const getAiStrings = (ui: UiStrings): AiStrings => ({
  summarize: ui.aiSummarize,
  loading: ui.aiLoading,
  send: ui.aiSend,
  error: ui.aiError,
  message: ui.aiMessage,
  float: ui.aiFloat,
  dock: ui.aiDock,
  fullscreen: ui.aiFullscreen,
  minimize: ui.aiMinimize,
  retry: ui.errorRetry,
  user: ui.speakerUser,
  assistant: ui.speakerAssistant,
});
