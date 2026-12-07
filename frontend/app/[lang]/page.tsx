import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SiteShell } from "@/components/SiteShell";
import { getPage } from "@/lib/api";
import { isLang } from "@/lib/i18n";
import { pageAlternates } from "@/lib/seo";

/** 請求時才向後端取資料（`next build` 時不連 API），結果由 `getPage` 快取。 */
async function loadHome(params: PageProps<"/[lang]">["params"]) {
  await connection();
  const { lang } = await params;
  return isLang(lang) ? getPage(lang, "/") : null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const page = await loadHome(params);
  if (!page) return {};
  return {
    title: page.documentTitle,
    description: page.description,
    alternates: await pageAlternates(page.path, page.lang),
  };
}

async function Home({ params }: PageProps<"/[lang]">) {
  const page = await loadHome(params);
  if (!page) notFound();

  return (
    <SiteShell lang={page.lang} path={page.path} isHome>
      {/* display: contents 讓 banner 與 article 在 DOM 排版上與原站一樣是 #index_container 的直接子元素 */}
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: page.html }} />
    </SiteShell>
  );
}

/** 首頁：大 banner 與圖片磚塊（不顯示內頁 banner）。 */
export default function HomePage(props: PageProps<"/[lang]">) {
  return (
    <Suspense fallback={null}>
      <Home {...props} />
    </Suspense>
  );
}
