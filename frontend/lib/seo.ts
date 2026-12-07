/**
 * 搜尋引擎相關設定：正式網址、canonical 與多語系（hreflang）連結。
 *
 * 正式網址由環境變數 `SITE_URL` 提供（例如 `https://www.example.com.tw`），於請求時讀取，
 * 換網域不必重建 image。未設定時視為「非正式環境」：robots.txt 禁止索引、sitemap 為空、
 * 頁面不輸出 canonical，避免測試主機被搜尋引擎收錄。
 */
import type { Metadata } from "next";

import { getPageList } from "@/lib/api";
import { DEFAULT_LANG, HTML_LANG, LANGS, localeHref } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";

/** 正式網址（不含結尾斜線）；未設定時回傳 null */
export function siteUrl(): string | null {
  const raw = process.env.SITE_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : null;
}

/** 頁面的完整網址，格式與原站相同，例如 `https://…/about/about-about?lang=tw` */
export function absoluteUrl(base: string, path: string, lang: Lang): string {
  return `${base}${localeHref(path, lang)}`;
}

/** 某路徑有內容的語系 → 完整網址（hreflang 用），並以預設語系作為 `x-default` */
export async function languageAlternates(
  base: string,
  path: string,
): Promise<Record<string, string>> {
  const lists = await Promise.all(LANGS.map((lang) => getPageList(lang)));
  const languages: Record<string, string> = {};
  LANGS.forEach((lang, i) => {
    if (lists[i].includes(path)) languages[HTML_LANG[lang]] = absoluteUrl(base, path, lang);
  });
  if (lists[LANGS.indexOf(DEFAULT_LANG)].includes(path)) {
    languages["x-default"] = absoluteUrl(base, path, DEFAULT_LANG);
  }
  return languages;
}

/**
 * 頁面 metadata 中的 `alternates`：canonical 一律指向帶 `?lang=` 的網址，
 * 讓不帶參數的網址（內容與 `?lang=tw` 相同）不會被當成重複頁面。
 */
export async function pageAlternates(
  path: string,
  lang: Lang,
): Promise<Metadata["alternates"] | undefined> {
  const base = siteUrl();
  if (!base) return undefined;
  return {
    canonical: absoluteUrl(base, path, lang),
    languages: await languageAlternates(base, path),
  };
}
