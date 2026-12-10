// Language codes: detecting a page body's language and normalizing a
// code to the form the site uses as a directory name.
//
// Chinese is normalized to "zh" (Simplified) or "zh-hant"
// (Traditional): the site treats the two scripts as separate
// languages, and plain "zh" names the default, Simplified. The
// script is decided by counting characters that exist in only one
// of the two scripts; no such character means Simplified, the larger
// readership.
//
// Detection is a placeholder, behind one type, until its final form
// is decided: the project expects a programmatic call to a local or
// cloud LLM. The heuristic below reads writing systems, which is
// enough for a prototype and is never treated as ground truth.

export type LanguageDetector = (text: string) => string;

// High-frequency characters written differently in the two scripts.
// Only characters whose simplified and traditional forms differ are
// listed, so shared characters never vote. (The lists are gollum-era
// data, carried over as they were.)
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

// Which Chinese script a code names. Region codes decide it
// directly; any other code is decided by the text.
export const chineseVariant = (code: string, text?: string): string => {
  if (["zh-tw", "zh-hk", "zh-mo", "zh-hant"].includes(code)) {
    return "zh-hant";
  }
  if (["zh-cn", "zh-sg", "zh-my", "zh-hans"].includes(code)) {
    return "zh";
  }
  if (text === undefined || text === "") {
    return "zh";
  }
  return countOf(text, TRADITIONAL_ONLY) > countOf(text, SIMPLIFIED_ONLY) ? "zh-hant" : "zh";
};

// Normalizes a language code to the form the site uses as a
// directory name. Chinese codes resolve to "zh" or "zh-hant";
// region variants of the supported languages collapse to the plain
// code. Unknown codes pass through in lower case, the form URLs
// compare and carry language tags in.
export const normalizeLanguage = (
  code: string | null | undefined,
  text?: string | null,
  supported: readonly string[] = [],
): string | null => {
  if (code === null || code === undefined || code === "") {
    return null;
  }
  const downcased = code.toLowerCase();
  if (downcased === "zh" || downcased.startsWith("zh-")) {
    return chineseVariant(downcased, text ?? undefined);
  }
  const base = downcased.split("-")[0] ?? "";
  return supported.includes(base) ? base : downcased;
};

export const detectLanguage: LanguageDetector = (text: string): string => {
  if (/[\u3040-\u30ff]/u.test(text)) {
    // Kana: Japanese, whatever the kanji say.
    return "ja";
  }
  if (/[\uac00-\ud7af]/u.test(text)) {
    return "ko";
  }
  if (/[\u0600-\u06ff]/u.test(text)) {
    return "ar";
  }
  if (/[\u4e00-\u9fff]/u.test(text)) {
    // Han characters without kana: Chinese, whose script the
    // normalization step decides.
    return "zh";
  }
  return "en";
};
