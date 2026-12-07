import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SiteShell } from "@/components/SiteShell";
import { getHomePage } from "@/lib/content";
import { isLang } from "@/lib/i18n";

async function loadHome(params: PageProps<"/[lang]">["params"]) {
  const { lang } = await params;
  return isLang(lang) ? getHomePage(lang) : null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const page = await loadHome(params);
  if (!page) return {};
  return { title: page.documentTitle, description: page.description };
}

/** 首頁：大 banner 與圖片磚塊（不顯示內頁 banner）。 */
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const page = await loadHome(params);
  if (!page) notFound();

  return (
    <SiteShell lang={page.lang} path={page.path} isHome>
      {/* display: contents 讓 banner 與 article 在 DOM 排版上與原站一樣是 #index_container 的直接子元素 */}
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: page.html }} />
    </SiteShell>
  );
}
