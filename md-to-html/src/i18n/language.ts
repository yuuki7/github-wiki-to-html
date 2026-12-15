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

// Characters whose Simplified and Traditional forms differ, in matching
// order; shared characters are absent, so they never vote. Carried over
// from the gollum-era implementation as they were.
const SIMPLIFIED_ONLY =
  "国这为们个汉语学习发现现实现问题时间过还进远运近" +
  "选择题写读听说书让识记讲许论证评访请课谁谢" +
  "钱钟长门问间关开闭阳阴队际陆陈随难电响轻" +
  "车马龙爱宝专东丝两严丧丰临丽举么乐乔习乡" +
  "买乱争于亏云亚产亩亲亿仅从仑仓仪们价众优" +
  "伙会伟传伤伦伪体余佣侠侣侥侦侧侨俭债倾偿" +
  "储儿兑党兰共关兴兹养兽内冈册写军农冯冲决" +
  "况冻净凉减凑凛几凤凫凭凯击凿刍划刘刚创删" +
  "别刭剐剑剧劝办务动励劲劳势勋";

const TRADITIONAL_ONLY =
  "國這為們個漢語學習發現實現問題時間過還進遠運近" +
  "選擇題寫讀聽說書讓識記講許論證評訪請課誰謝" +
  "錢鐘長門問間關開閉陽陰隊際陸陳隨難電響輕" +
  "車馬龍愛寶專東絲兩嚴喪豐臨麗舉麼樂喬習鄉" +
  "買亂爭於虧雲亞產畝親億僅從侖倉儀們價眾優" +
  "夥會偉傳傷倫偽體餘傭俠侶僥偵側僑儉債傾償" +
  "儲兒兌黨蘭共關興茲養獸內岡冊寫軍農馮沖決" +
  "況凍淨涼減湊凜幾鳳鳧憑凱擊鑿芻劃劉剛創刪" +
  "別剄剮劍劇勸辦務動勵勁勞勢勳";

const countOf = (text: string, characters: string): number => {
  const set = new Set(characters);
  let count = 0;
  for (const character of text) {
    if (set.has(character)) {
      count += 1;
    }
  }
  return count;
};

// Which Chinese script a code names: a script or region subtag decides
// directly; a bare code is read from the text, Simplified by default.
const chineseScript = (subtags: string[], text: string | undefined): string => {
  if (subtags.some((subtag) => ["hant", "tw", "hk", "mo"].includes(subtag))) {
    return "zh-hant";
  }
  if (subtags.some((subtag) => ["hans", "cn", "sg", "my"].includes(subtag))) {
    return "zh";
  }
  if (!text) {
    return "zh";
  }
  return countOf(text, TRADITIONAL_ONLY) > countOf(text, SIMPLIFIED_ONLY) ? "zh-hant" : "zh";
};

/**
 * A language code as the site reads it: region variants collapse to the
 * declared base, and Chinese resolves to a script code. The module
 * reports codes as written; their meaning is the site's.
 * @param code - The code as written, in any case, region variants included.
 * @param supportedLanguages - The site's declared languages.
 * @param text - The page's text, deciding a bare Chinese code's script.
 * @returns The declared language it names, or the code itself, downcased,
 * when it names none of them.
 */
export const interpretLanguage = (
  code: string,
  supportedLanguages: readonly string[],
  text?: string,
): string => {
  const downcased = code.trim().toLowerCase().replaceAll("_", "-");

  // A bare zh is declared as Simplified, but the text may say Traditional,
  // so it alone does not settle by exact match.
  if (downcased !== "zh" && supportedLanguages.includes(downcased)) {
    return downcased;
  }
  const [base, ...subtags] = downcased.split("-");
  if (base === "zh") {
    return chineseScript(subtags, text);
  }
  return base !== undefined && supportedLanguages.includes(base) ? base : downcased;
};
