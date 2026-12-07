import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { apiBaseUrl } from "@/lib/api";
import type { PageList } from "@/lib/api";
import { DEFAULT_LANG, isLang } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";

/** 不存在頁面改寫的目標（app/[lang]/not-found-404） */
const NOT_FOUND_ROUTE = "/not-found-404";

/** 各語系的頁面路徑清單，在記憶體中快取一分鐘，用來在串流前就決定 404 狀態碼。 */
const PATHS_TTL_MS = 60_000;
const pathCache = new Map<Lang, { paths: Set<string>; expires: number }>();

async function knownPaths(lang: Lang): Promise<Set<string> | null> {
  const cached = pathCache.get(lang);
  if (cached && cached.expires > Date.now()) return cached.paths;
  try {
    const res = await fetch(`${apiBaseUrl()}/api/v1/pages?lang=${lang}`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return null;
    const { paths } = (await res.json()) as PageList;
    const entry = { paths: new Set(paths), expires: Date.now() + PATHS_TTL_MS };
    pathCache.set(lang, entry);
    return entry.paths;
  } catch {
    // 後端暫時連不到時不擋請求，交給頁面自己處理（畫面一樣會顯示 404）
    return null;
  }
}

/**
 * 對外網址沿用原站格式（`/about/about-about?lang=tw`），
 * 內部改寫成 `/[lang]/...` 路由，讓 layout 與頁面都能拿到語系。
 * 不存在的頁面在這裡就改寫到 404 路由：內容頁是串流輸出，在頁面內才發現不存在只能回 200。
 */
export async function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const query = url.searchParams.get("lang");
  const lang = isLang(query) ? query : DEFAULT_LANG;
  const sitePath = url.pathname.replace(/\/+$/, "") || "/";

  const paths = await knownPaths(lang);
  const target = paths && !paths.has(sitePath) ? NOT_FOUND_ROUTE : sitePath;

  url.searchParams.delete("lang");
  url.pathname = target === "/" ? `/${lang}` : `/${lang}${target}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // 排除 Next.js 內部路徑、API 與所有帶副檔名的靜態檔（public/ 下的圖片、CSS、PDF 等）
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
