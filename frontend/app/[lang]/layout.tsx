import type { Metadata } from "next";

import { DEFAULT_LANG, HTML_LANG, LANGS, isLang } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "基鼎科技股份有限公司",
};

export async function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

/** 與原站相同順序載入的樣式表（檔案位於 public/css，取自原站） */
const STYLESHEETS = [
  "/css/bootstrap.min.css",
  "/css/font-awesome.min.css",
  "/css/owl.carousel.css",
  "/css/owl.theme.css",
  "/css/responsive-tables.css",
  "/css/jquery.lightbox-0.5.css",
  "/css/slidebars.min.css",
  "https://fonts.googleapis.com/css?family=Play:400,700",
  "/css/style.css",
] as const;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang: rawLang } = await params;
  const lang = isLang(rawLang) ? rawLang : DEFAULT_LANG;

  return (
    <html lang={HTML_LANG[lang]}>
      <head>
        {STYLESHEETS.map((href) => (
          <link key={href} rel="stylesheet" href={href} precedence="original" />
        ))}
        <link rel="stylesheet" href={`/css/lang-${lang}.css`} precedence="original" />
      </head>
      <body>{children}</body>
    </html>
  );
}
