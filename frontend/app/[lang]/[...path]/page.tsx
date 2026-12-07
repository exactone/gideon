import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SiteShell } from "@/components/SiteShell";
import { getPage } from "@/lib/api";
import { isLang } from "@/lib/i18n";
import { pageAlternates } from "@/lib/seo";

/**
 * Cache Components 要求至少回傳一組參數；頁面內容在請求時才取得，
 * 所以這裡只需讓 build 產生共用的外殼，不必（也無法）在 build 時列出全部頁面。
 */
export function generateStaticParams() {
  return [{ path: ["about"] }];
}

/** 請求時才向後端取資料（`next build` 時不連 API），結果由 `getPage` 快取。 */
async function loadPage(params: PageProps<"/[lang]/[...path]">["params"]) {
  await connection();
  const { lang, path } = await params;
  if (!isLang(lang)) return null;
  return getPage(lang, `/${path.join("/")}`);
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[...path]">): Promise<Metadata> {
  const page = await loadPage(params);
  if (!page) return {};
  return {
    title: page.documentTitle,
    description: page.description,
    alternates: await pageAlternates(page.path, page.lang),
  };
}

async function Content({ params }: PageProps<"/[lang]/[...path]">) {
  const page = await loadPage(params);
  if (!page) notFound();

  return (
    <SiteShell lang={page.lang} path={page.path}>
      {/* 內容來自公司自有原站快照（受信任來源）；之後若開放後台編輯，需在後端寫入時做 HTML 清洗 */}
      <section dangerouslySetInnerHTML={{ __html: page.html }} />
    </SiteShell>
  );
}

/** 通用內容頁：呈現原站 `#content` 區塊。 */
export default function ContentPage(props: PageProps<"/[lang]/[...path]">) {
  return (
    <Suspense fallback={null}>
      <Content {...props} />
    </Suspense>
  );
}
