/** 語系設定：與原站一致以 query `?lang=` 區分，不帶參數時預設 tw。 */

export const LANGS = ["tw", "en", "cn"] as const;
export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = "tw";

export function isLang(value: string | null | undefined): value is Lang {
  return value != null && (LANGS as readonly string[]).includes(value);
}

/** `<html lang>` 屬性值 */
export const HTML_LANG: Record<Lang, string> = {
  tw: "zh-Hant-TW",
  en: "en",
  cn: "zh-Hans-CN",
};

/** 語系選單上顯示的名稱（三語系介面中都相同，與原站一致） */
export const LANG_NAMES: Record<Lang, string> = {
  en: "English",
  tw: "中文（繁體）",
  cn: "中文（簡體）",
};

/** 語系選單的排列順序（與原站一致） */
export const LANG_MENU_ORDER: readonly Lang[] = ["en", "tw", "cn"];

/** 產生帶語系參數的站內連結，例如 `/about/about-about?lang=tw` */
export function localeHref(path: string, lang: Lang): string {
  return `${path}?lang=${lang}`;
}
