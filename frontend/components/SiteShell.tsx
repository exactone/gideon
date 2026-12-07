import Link from "next/link";
import type { ReactNode } from "react";

import { Dropdown } from "@/components/Dropdown";
import { ShellClient, SlidebarToggle } from "@/components/ShellClient";
import { getMenu } from "@/lib/api";
import type { MenuNode } from "@/lib/api";
import { LANG_MENU_ORDER, LANG_NAMES, localeHref } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";
import { ASSETS, COMPANY_NAME_EN, CONTACT, UI_TEXT, isActive } from "@/lib/site";

interface SiteShellProps {
  lang: Lang;
  /** 目前頁面的原站路徑（不含語系），用於選單 active 與語系切換 */
  path: string;
  /** 首頁：header 用 `index_header`，且不顯示內頁 banner（首頁內容自帶大 banner） */
  isHome?: boolean;
  children: ReactNode;
}

/** 選單文字中的 `\n` 還原為原站的 `<br>` */
function MultilineLabel({ text }: { text: string }) {
  const lines = text.split("\n");
  return lines.map((line, index) => (
    <span key={line}>
      {index > 0 && <br />}
      {line}
    </span>
  ));
}

interface MenuProps {
  lang: Lang;
  path: string;
  menu: MenuNode[];
}

function MainMenuItems({ lang, path, menu }: MenuProps) {
  return menu.map((item) => {
    const label = item.label;
    const title = label.replace("\n", " ");
    const active = isActive(item, path);

    if (item.children) {
      return (
        <Dropdown
          key={item.path}
          className={active ? "dropdown active" : "dropdown"}
          title={title}
          toggle={
            <>
              <MultilineLabel text={label} />{" "}
              <i className="fa fa-caret-down" aria-hidden="true" />
            </>
          }
        >
          <ul className="dropdown-menu" role="menu">
            {item.children.map((child) => (
              <li key={child.path}>
                <Link href={localeHref(child.path, lang)} title={child.label}>
                  {child.label}
                </Link>
              </li>
            ))}
          </ul>
        </Dropdown>
      );
    }

    return (
      <li key={item.path} itemProp="name" className={active ? "active" : undefined}>
        <Link itemProp="url" href={localeHref(item.path, lang)} title={title}>
          <MultilineLabel text={label} />
        </Link>
      </li>
    );
  });
}

function LanguageMenu({ lang, path, className }: { lang: Lang; path: string; className: string }) {
  return (
    <Dropdown
      id={className.includes("language-lg") ? "language_area" : undefined}
      className={className}
      title={LANG_NAMES[lang]}
      toggle={
        <>
          <i className="fa fa-globe" aria-hidden="true" />
          <i className="caret" />
        </>
      }
    >
      <ul className="dropdown-menu mobile-othernav" role="menu">
        {LANG_MENU_ORDER.map((code) => (
          <li key={code}>
            {/* 切換語系會換掉整個 root layout（含 <html lang>），用一般連結整頁載入 */}
            <a href={localeHref(path, code)} title={LANG_NAMES[code]}>
              {LANG_NAMES[code]}
            </a>
          </li>
        ))}
      </ul>
    </Dropdown>
  );
}

function Slidebar({ lang, path, menu }: MenuProps) {
  return (
    <nav>
      <div id="nav" className="col-xs-12">
        <div className="navbar navbar-default" id="mainnav">
          <div className="navbar-collapse">
            <ul id="main_menu" className="nav navbar-nav" role="navigation">
              <LanguageMenu lang={lang} path={path} className="language-sm-xs dropdown" />
              <MainMenuItems lang={lang} path={path} menu={menu} />
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
}

function Header({ lang, path, menu, isHome }: MenuProps & { isHome: boolean }) {
  return (
    <header>
      <div id="header" className={isHome ? "index_header navbar-fixed-top" : "in_header navbar-fixed-top"}>
        <nav className="navbar">
          <div id="header-in" className="container">
            <div className="row">
              <div id="nav-xs-bt" className="visible-sm visible-xs">
                <SlidebarToggle />
              </div>
              <div id="company_logo" className="navbar-header col-sm-3">
                <Link id="logo" className="logo-img" href={localeHref("/", lang)} title={COMPANY_NAME_EN}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- 重現原站，沿用原始圖檔與尺寸 */}
                  <img alt={COMPANY_NAME_EN} title={COMPANY_NAME_EN} src={ASSETS.logo} />
                </Link>
              </div>
              <div id="navbar-1" className="collapse navbar-collapse col-sm-9">
                <div className="navbar-header visible-xs" />
                <ul id="other-nav" className="nav navbar-nav visible-xs" />
                <ul id="main_menu" className="nav navbar-nav hidden-sm" role="navigation">
                  <MainMenuItems lang={lang} path={path} menu={menu} />
                  <LanguageMenu
                    lang={lang}
                    path={path}
                    className="dropdown language-lg hidden-sm hidden-xs"
                  />
                </ul>
              </div>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}

function InnerBanner() {
  return (
    <div id="mainbanner" className="in-banner">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hidden-xs" src={ASSETS.innerBanner} alt={COMPANY_NAME_EN} title={COMPANY_NAME_EN} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="visible-xs" src={ASSETS.innerBannerMobile} alt={COMPANY_NAME_EN} title={COMPANY_NAME_EN} />
    </div>
  );
}

function Footer({ lang }: { lang: Lang }) {
  return (
    <div className="footer-container">
      <footer>
        <div id="footer">
          <div className="container">
            <div className="row">
              <div id="cominfo" className="col-sm-12">
                <ul className="nav nav-stacked">
                  <li id="footer_logo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ASSETS.footerLogo} alt={COMPANY_NAME_EN} title={COMPANY_NAME_EN} />
                  </li>
                  <li>
                    <a href={`tel:${CONTACT.tel}`} title={`Tel : ${CONTACT.tel}`}>
                      <i className="fa fa-phone" /> Tel : {CONTACT.tel}
                    </a>
                  </li>
                  <li>
                    <a href={`tel:${CONTACT.fax}`} title={`Fax : ${CONTACT.fax}`}>
                      <i className="fa fa-fax" /> Fax : {CONTACT.fax}
                    </a>
                  </li>
                  {CONTACT.emails.map((email, index) => (
                    <li key={email}>
                      <a href={`mailto:${email}`} title={index === 0 ? `Email : ${email}` : email}>
                        <i className="fa fa-envelope" /> {index === 0 ? `Email : ${email}` : email}
                      </a>
                    </li>
                  ))}
                  <li>
                    <a href={CONTACT.mapUrl} target="_blank" rel="noopener" title={CONTACT.address}>
                      <i className="fa fa-map-marker" /> {CONTACT.address}
                    </a>
                  </li>
                </ul>
              </div>
              <div id="footer_link" className="col-sm-12">
                <ul className="list-inline text-center">
                  <li>
                    <a href="//www.gtut.com.tw/" target="_blank" rel="noopener">
                      Design by GTUT
                    </a>
                  </li>
                  <li>
                    <Link href={localeHref("/sitemap", lang)}>{UI_TEXT.sitemap[lang]}</Link>
                  </li>
                  <li>
                    <Link href={localeHref("/privacy", lang)}>{UI_TEXT.privacy[lang]}</Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** 全站共用版面，DOM 結構與 class 名稱與原站一致，以沿用原站 CSS；主選單由後端 API 提供。 */
export async function SiteShell({ lang, path, isHome = false, children }: SiteShellProps) {
  const menu = await getMenu(lang);
  return (
    <ShellClient slidebar={<Slidebar lang={lang} path={path} menu={menu} />}>
      <div id="index_container" className="container-fluid">
        <Header lang={lang} path={path} menu={menu} isHome={isHome} />
        {!isHome && <InnerBanner />}
        {children}
        <Footer lang={lang} />
      </div>
    </ShellClient>
  );
}
