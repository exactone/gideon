import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SiteShell } from "@/components/SiteShell";
import { getPage, listPageSegments } from "@/lib/content";
import { isLang } from "@/lib/i18n";

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  if (!isLang(params.lang)) return [];
  const segments = await listPageSegments(params.lang);
  return segments.map((path) => ({ path }));
}

async function loadPage(params: PageProps<"/[lang]/[...path]">["params"]) {
  const { lang, path } = await params;
  if (!isLang(lang)) return null;
  return getPage(lang, path);
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/[...path]">): Promise<Metadata> {
  const page = await loadPage(params);
  if (!page) return {};
  return { title: page.documentTitle, description: page.description };
}

/** 通用內容頁：呈現原站 `#content` 區塊。 */
export default async function ContentPage({ params }: PageProps<"/[lang]/[...path]">) {
  const page = await loadPage(params);
  if (!page) notFound();

  return (
    <SiteShell lang={page.lang} path={page.path}>
      {/* 內容來自公司自有原站快照（受信任來源）；改為 DB 來源後，需在後端寫入時做 HTML 清洗 */}
      <section dangerouslySetInnerHTML={{ __html: page.html }} />
    </SiteShell>
  );
}
