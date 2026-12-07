/**
 * 全站共用的固定資料：介面文字、聯絡資訊、素材路徑（三語系相同或極少變動，不入庫）。
 * 內容取自原站（reference/original-site/）；主選單改由後端 API（/api/v1/menu）提供。
 */
import type { MenuNode } from "@/lib/api";
import type { Lang } from "@/lib/i18n";

export type Localized = Record<Lang, string>;

export const COMPANY_NAME_EN = "ADVANCED COMBUSTION TECHNOLOGIES CO., LTD.";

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
export function isActive(item: MenuNode, currentPath: string): boolean {
  return (
    item.path === currentPath || (item.children ?? []).some((child) => child.path === currentPath)
  );
}
