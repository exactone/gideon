import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { DEFAULT_LANG, isLang } from "@/lib/i18n";

/**
 * 對外網址沿用原站格式（`/about/about-about?lang=tw`），
 * 內部改寫成 `/[lang]/...` 路由，讓 layout 與頁面都能拿到語系。
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const query = url.searchParams.get("lang");
  const lang = isLang(query) ? query : DEFAULT_LANG;

  url.searchParams.delete("lang");
  url.pathname = url.pathname === "/" ? `/${lang}` : `/${lang}${url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // 排除 Next.js 內部路徑、API 與所有帶副檔名的靜態檔（public/ 下的圖片、CSS、PDF 等）
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
