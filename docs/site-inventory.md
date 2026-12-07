# 原站盤點（階段 1）

- 來源：https://www.act-gideon.com.tw/ ，擷取日期 2026-12-07
- 公司：基鼎科技股份有限公司（ADVANCED COMBUSTION TECHNOLOGIES CO., LTD. / ACT Gideon）
- 原始快照：`reference/original-site/`
  - `html/{tw,en,cn}/`：各頁原始 HTML（檔名把路徑的 `/` 換成 `__`）
  - `assets/`：所有圖片、CSS、PDF、favicon，保留原站路徑與檔名
  - `screenshots/`：每頁 1440px（桌面）與 390px（手機）首屏截圖（本機參考，不進 git）
- 原站技術：Bootstrap 3 + jQuery（owl.carousel、lazyload、slidebars），由 GTUT 建置

## 語系

| 語系 | 原站 URL | 內容狀況 |
| --- | --- | --- |
| English | 不帶參數（**原站預設語系**） | 獨立撰寫，內容比中文版多；`/about/about-wanted` 回 **404** |
| 繁體中文 | `?lang=tw` | 完整 |
| 簡體中文 | `?lang=cn` | 與繁中逐字對應（繁簡轉換） |

## 選單樹

```
關於基鼎 (/about)                         ← 分類頁
├── 關於          /about/about-about
├── 最先進技術    /about/about-state-of-the-art
└── 徵求          /about/about-wanted
性能與優勢        /performance_and_benefits
安裝實例 (/project_sites)                 ← 分類頁
├── 安裝實例      /project_sites/project-sites-project-sites
└── 安裝實例列表  /project_sites/project-sites-project-sites-list
產品              /product
最先進技術        /state-of-the-art      ← 與「關於 > 最先進技術」是不同頁面、內容不同
聯絡我們          /contact
檔案下載          /download
🌐 語系切換（English / 中文（繁體）/ 中文（簡體））
```

頁尾另有：網站地圖 `/sitemap`、隱私權政策 `/privacy`。

## 頁面清單

| 路徑 | 標題（tw） | 頁面類型 | 內容量（tw 字元） | 備註 |
| --- | --- | --- | --- | --- |
| `/` | — | 首頁 | 1453 | 全幅輪播 banner + 5 格圖片磚（連到安裝實例 / 關於）+「更多」連到最先進技術 |
| `/about` | 關於基鼎 | 分類頁 | 34 | 子頁卡片列表（圖片皆為 `nopic.png` + 「更多」按鈕） |
| `/about/about-about` | 關於 | 內容頁 | 1871 | 9 個區塊（`about-zone1`～`9`），含輪播、條列、`NO<sub>x</sub>` 下標 |
| `/about/about-state-of-the-art` | 最先進技術 | 內容頁 | 2185 | 4 張圖 |
| `/about/about-wanted` | 徵求 | 內容頁 | 62 | 英文版 404 |
| `/performance_and_benefits` | 性能與優勢 | 內容頁 | 701 | |
| `/project_sites` | 安裝實例 | 分類頁 | 31 | 同 `/about` 卡片列表 |
| `/project_sites/project-sites-project-sites` | 安裝實例 | 內容頁 | 1039 | 圖片最多（site1～6 共 29 張） |
| `/project_sites/project-sites-project-sites-list` | 安裝實例列表 | 內容頁 | 1993 | 表格型內容 |
| `/product` | 產品 | 內容頁 | 462 | 6 張產品圖 + 4 個規格表格 |
| `/state-of-the-art` | 最先進技術基鼎極低氮氧化物燃燒器 | 內容頁 | 4504 | 內容最多 |
| `/contact` | 聯絡我們 | 特殊頁 | 259 | Google Maps iframe + 聯絡表單（含驗證碼） |
| `/download` | 檔案下載 | 內容頁 | 13 | 只有 1 個 PDF：`gideon_burner_introduction_(940723)final.pdf` |
| `/sitemap` | 網站地圖 | 自動產生 | 71 | 由選單樹產生 |
| `/privacy` | 隱私權政策 | 內容頁 | 5497 | 三語系內容相同（未翻譯） |

## 共用版面

- **Header**：固定在頂端、半透明；左側 logo（`/proimage/banner/2018/1534151118.png`），右側主選單（含下拉）＋地球圖示語系選單；手機版改為右側滑出選單（slidebars）。
- **內頁 banner**：所有內頁共用同一組，桌面 `1534412850.jpg`、手機 `1534506469.jpg`。
- **頁首區**：置中 `h1` + 分隔線 + 麵包屑（首頁 / 分類 / 頁面）。
- **內容區**：Bootstrap `container`，每個區塊是 `txtNormal col-xs-12 section-padding`，區塊標題用 `h4`；部分區塊尾端有「更多資訊: <連結>」。
- **Footer**：logo、Tel、Fax、兩個 Email、英文地址（連到 Google Maps）；底列「Design by GTUT／網站地圖／隱私權政策」。

## 設計樣式（取自 `style.css`）

- 主色：深灰 `#2e2e2e`、橘 `#ff850a`；其他：`#e5e5e5`、`#f5f5f5`、`#e15f1e`
- 字型：`'Play'`、`'Lora'`、`league-gothic`、`微軟正黑體`；圖示用 FontAwesome 4
- 首頁背景圖：`/images/index-main-06.jpg`、`index-main-06-sm.jpg`（CSS 引用）

## 素材

共 81 個檔案、約 4.2 MB（含 CSS 與 favicon），分佈：

- `/proimage/banner/2018/`：logo、banner（6 個）
- `/images/`：首頁磚塊圖（桌面 / 手機各 5 張）、banner 標題圖、`nopic.png`
- `/proimage/images/PROJECT SITES/`：安裝實例照片 29 張（**路徑含空白**）
- `/proimage/images/STATE OF THE ART/`、`about/`、`product/`：各內容頁圖片
- `/proimage/control_page/`：下載用 PDF

## 已決定事項（2026-12-07）

1. **公司名稱**：基鼎科技股份有限公司。
2. **預設語系**：不帶參數時為 `tw`（與原站的英文預設不同）。
3. **語系範圍**：`tw`、`en`、`cn` 三語系同時做；英文版 `/about/about-wanted` 原站即為 404，比照處理。
4. **聯絡表單**：寄信功能暫緩；聯絡我們頁面改為提供 `shyh1215@ms37.hinet.net`、`shyh1215@gmail.com` 讓訪客主動接洽（保留 Google Maps）。
5. **含空白的路徑**：改為小寫加連字號，例如 `PROJECT SITES/` → `project-sites/`、`STATE OF THE ART/` → `state-of-the-art/`；檔名本身不變。

## 待決定事項

- **分類頁**（`/about`、`/project_sites`）卡片圖都是 `nopic.png`，是否照原樣重現？
