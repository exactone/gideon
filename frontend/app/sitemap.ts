import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { getPageList } from "@/lib/api";
import { LANGS } from "@/lib/i18n";
import { absoluteUrl, languageAlternates, siteUrl } from "@/lib/seo";

/**
 * /sitemap.xml：列出三語系的所有頁面，並附上各語系對應網址（hreflang）。
 * 頁面清單來自後端，所以在請求時才產生（`next build` 時不連 API）；未設定 SITE_URL 時為空。
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = siteUrl();
  if (!base) return [];

  const entries: MetadataRoute.Sitemap = [];
  for (const lang of LANGS) {
    for (const path of await getPageList(lang)) {
      entries.push({
        url: absoluteUrl(base, path, lang),
        priority: path === "/" ? 1 : 0.7,
        alternates: { languages: await languageAlternates(base, path) },
      });
    }
  }
  return entries;
}
