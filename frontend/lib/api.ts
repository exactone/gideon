/**
 * 後端 API client（Server Components 專用）。
 * 回應型別與 backend/app/schemas.py 的 Pydantic schema 一致。
 */
import { cacheLife, cacheTag } from "next/cache";

import type { Lang } from "@/lib/i18n";

export interface BreadcrumbItem {
  label: string;
  href: string | null;
}

export interface PageContent {
  /** 原站路徑，例如 `/about/about-about`；首頁為 `/` */
  path: string;
  lang: Lang;
  /** 頁面標題；`\n` 代表原站的 `<br>` */
  title: string;
  documentTitle: string;
  description: string;
  breadcrumb: BreadcrumbItem[];
  /** 原站 `#content` 區塊 HTML（已轉換連結與圖片路徑） */
  html: string;
}

export interface MenuNode {
  /** `\n` 代表原站的 `<br>` */
  label: string;
  path: string;
  /** 有值代表分類節點（原站選單上的分類本身不可點） */
  children?: MenuNode[];
}

export interface PageList {
  lang: Lang;
  paths: string[];
}

/** 叢集內為 `http://backend:8000`，本機開發為 `http://localhost:8000` */
export function apiBaseUrl(): string {
  return process.env.API_BASE_URL ?? "http://localhost:8000";
}

class ApiError extends Error {}

async function apiGet<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const url = `${apiBaseUrl()}/api/v1${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) throw new ApiError(`GET ${url} 失敗：HTTP ${res.status}`);
  return (await res.json()) as T;
}

/*
 * 以下函式結果快取數分鐘，內容更新後最晚數分鐘生效。
 * 呼叫端需先 `await connection()`，讓資料在請求時才取得，`next build` 時不必連到後端。
 */

export async function getPage(lang: Lang, path: string): Promise<PageContent | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return apiGet<PageContent>("/page", { path, lang });
}

/** 某語系所有頁面的路徑（sitemap 與 hreflang 用） */
export async function getPageList(lang: Lang): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return (await apiGet<PageList>("/pages", { lang }))?.paths ?? [];
}

export async function getMenu(lang: Lang): Promise<MenuNode[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("content");
  return (await apiGet<MenuNode[]>("/menu", { lang })) ?? [];
}
