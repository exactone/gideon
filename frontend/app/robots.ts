import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { siteUrl } from "@/lib/seo";

/**
 * /robots.txt：正式環境（有設定 SITE_URL）允許收錄並指向 sitemap；
 * 未設定時禁止所有爬蟲，避免測試主機被收錄。在請求時讀取環境變數，換網域不必重建 image。
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const base = siteUrl();
  if (!base) return { rules: { userAgent: "*", disallow: "/" } };

  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${base}/sitemap.xml`,
  };
}
