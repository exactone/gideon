/**
 * 頁面內容讀取。階段 2 先讀 scripts/extract_original.py 產生的 JSON，
 * 階段 4 改為呼叫後端 API（回傳結構與此處型別一致）。
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import type { Lang } from "@/lib/i18n";

export interface BreadcrumbItem {
  label: string;
  href: string | null;
}

export interface PageContent {
  /** 原站路徑，例如 `/about/about-about` */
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

const CONTENT_DIR = path.join(process.cwd(), "content", "pages");
const SEGMENT = /^[a-z0-9_-]+$/i;

export async function getPage(lang: Lang, segments: string[]): Promise<PageContent | null> {
  "use cache";
  // 只接受單純的路徑片段，避免 `..` 之類的路徑穿越
  if (segments.length === 0 || !segments.every((s) => SEGMENT.test(s))) {
    return null;
  }
  const file = path.join(CONTENT_DIR, lang, `${segments.join("__")}.json`);
  try {
    return JSON.parse(await readFile(file, "utf-8")) as PageContent;
  } catch {
    return null;
  }
}

export async function listPageSegments(lang: Lang): Promise<string[][]> {
  const files = await readdir(path.join(CONTENT_DIR, lang));
  return files
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -".json".length).split("__"));
}
