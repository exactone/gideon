/**
 * 全站共用資料：選單、介面文字、聯絡資訊。
 * 內容取自原站（reference/original-site/），之後改由後端 API 提供。
 */
import type { Lang } from "@/lib/i18n";

export type Localized = Record<Lang, string>;

export interface MenuLink {
  label: Localized;
  path: string;
}

export interface MenuGroup {
  label: Localized;
  /** 分類頁路徑，用來判斷目前所在分類（原站選單上的分類本身不可點） */
  path: string;
  children: MenuLink[];
}

export type MenuItem = MenuLink | MenuGroup;

export function isMenuGroup(item: MenuItem): item is MenuGroup {
  return "children" in item;
}

export const COMPANY_NAME_EN = "ADVANCED COMBUSTION TECHNOLOGIES CO., LTD.";

/** 主選單；label 中的 `\n` 代表原站的 `<br>` */
export const MAIN_MENU: MenuItem[] = [
  {
    label: { tw: "關於基鼎", en: "ABOUT", cn: "关于基鼎" },
    path: "/about",
    children: [
      { label: { tw: "關於", en: "ABOUT", cn: "关于" }, path: "/about/about-about" },
      {
        label: { tw: "最先進技術", en: "STATE OF THE ART", cn: "最先进技术" },
        path: "/about/about-state-of-the-art",
      },
      { label: { tw: "徵求", en: "WANTED", cn: "徵求" }, path: "/about/about-wanted" },
    ],
  },
  {
    label: { tw: "性能與優勢", en: "PERFORMANCE\n& BENEFITS", cn: "性能与优势" },
    path: "/performance_and_benefits",
  },
  {
    label: { tw: "安裝實例", en: "PROJECT SITES", cn: "安装实例" },
    path: "/project_sites",
    children: [
      {
        label: { tw: "安裝實例", en: "PROJECT SITES", cn: "安装实例" },
        path: "/project_sites/project-sites-project-sites",
      },
      {
        label: { tw: "安裝實例列表", en: "PROJECT SITES LIST", cn: "安装实例列表" },
        path: "/project_sites/project-sites-project-sites-list",
      },
    ],
  },
  { label: { tw: "產品", en: "PRODUCT", cn: "产品" }, path: "/product" },
  {
    label: { tw: "最先進技術", en: "STATE OF THE ART", cn: "最先进技术" },
    path: "/state-of-the-art",
  },
  { label: { tw: "聯絡我們", en: "CONTACT", cn: "联络我们" }, path: "/contact" },
  { label: { tw: "檔案下載", en: "DOWNLOAD", cn: "档案下载" }, path: "/download" },
];

export const UI_TEXT = {
  sitemap: { tw: "網站地圖", en: "Site Map", cn: "网站地图" },
  privacy: { tw: "隱私權政策", en: "Privacy Policy", cn: "隐私权政策" },
} satisfies Record<string, Localized>;

/** 頁尾聯絡資訊（原站三語系相同） */
export const CONTACT = {
  tel: "+886-3-578-8508",
  fax: "+886-3-578-8510",
  emails: ["shyh1215@ms37.hinet.net", "shyh1215@gmail.com"],
  address: "4th F., No.13, Industry E.Rd.9, Science-Based Industrial Park Hsinchu, Taiwan",
  mapUrl: "https://goo.gl/maps/Z2hoMh53EML2",
} as const;

export const ASSETS = {
  logo: "/proimage/banner/2018/1534151118.png",
  footerLogo: "/proimage/banner/2018/1534401233.png",
  innerBanner: "/proimage/banner/2018/1534412850.jpg",
  innerBannerMobile: "/proimage/banner/2018/1534506469.jpg",
} as const;

/** 選單項目是否屬於目前頁面（用於 `active` class） */
export function isActive(item: MenuItem, currentPath: string): boolean {
  if (isMenuGroup(item)) {
    return (
      currentPath === item.path || item.children.some((child) => child.path === currentPath)
    );
  }
  return item.path === currentPath;
}
