# CLAUDE.md — gideon

本檔案為本專案的專屬說明，優先於 `~/.claude/CLAUDE.md` 的全域慣例；未提及的部分沿用全域慣例。

## 溝通語言

- 與我互動（回覆、說明、提問、計畫）一律使用**繁體中文（台灣用語）**。
- 程式碼、指令、檔名、套件名稱與技術專有名詞維持原文；程式碼註解與 commit message 也使用繁體中文。

## 專案目標

重現公司（基鼎科技股份有限公司 / ACT Gideon）既有的靜態網站，參考頁面：
https://www.act-gideon.com.tw/about/about-about?lang=tw

- 以「內容與版面忠實重現」為優先，再逐步改為資料驅動（內容存 DB、透過 API 提供）。
- 網站內容（文字、圖片）屬於公司自有素材；不要自行杜撰公司資訊（地址、電話、沿革等），缺資料時先問我。
- 多語系：`tw`（繁中）、`en`（英文）、`cn`（簡中）三語系同時支援，以 query `?lang=` 區分；**不帶參數時預設 `tw`**（注意：原站不帶參數時是英文，本專案刻意改為 `tw`）。
- 聯絡表單的寄信功能暫緩；聯絡我們頁面先提供 `shyh1215@ms37.hinet.net`、`shyh1215@gmail.com` 兩個 email 讓訪客主動接洽。
- 原站盤點結果見 `docs/site-inventory.md`，原始快照在 `reference/original-site/`。

## 技術棧

| 層 | 技術 |
| --- | --- |
| 後端 | Python 3.14 + FastAPI（`uv` 管理） |
| 資料庫 | PostgreSQL（SQLAlchemy 2.x async，driver 用 psycopg 3：`postgresql+psycopg://`；Alembic migration） |
| 前端 | Next.js（App Router）+ React + TypeScript |
| 部署 | Kubernetes：前端 / 後端 / DB 各自跑在 pod 內，透過 Service 溝通；本機與一般 VM 用 k3s，雲端用託管 k8s；manifest 用 Kustomize 管理 |

## 目錄結構（規劃）

```
gideon/
├── CLAUDE.md
├── backend/                # FastAPI 專案（uv 管理，pyproject.toml / uv.lock 在此）
│   ├── app/
│   │   ├── main.py         # FastAPI app 進入點
│   │   ├── api/            # 路由層：只做 I/O 與驗證
│   │   ├── services/       # 商業邏輯
│   │   ├── models.py       # SQLAlchemy ORM models
│   │   ├── schemas.py      # Pydantic schemas
│   │   └── db.py           # engine / session / Depends
│   ├── alembic/            # migrations
│   ├── tests/
│   └── Dockerfile
├── frontend/               # Next.js + TypeScript
│   ├── app/                # 路由，例如 app/about/[slug]/page.tsx
│   ├── components/
│   ├── lib/                # API client、型別
│   ├── public/             # 靜態圖片（logo、banner）
│   └── Dockerfile
└── deploy/k8s/             # Kustomize
    ├── base/               # postgres（StatefulSet+PVC）、backend（Deployment+migration Job）、frontend、ingress
    └── overlays/
        ├── local/          # 本機 / VM 上的 k3s，DB 在叢集內
        └── cloud/          # 雲端，可改接託管 DB
```

## 常用指令

後端（在 `backend/` 內）：

```bash
uv sync                                   # 安裝依賴
uv run fastapi dev app/main.py            # 開發伺服器 http://localhost:8000
uv run alembic revision --autogenerate -m "msg"
uv run alembic upgrade head
uv run pytest
uv run ruff check . && uv run ruff format .
```

前端（在 `frontend/` 內）：

```bash
npm install
npm run dev                               # http://localhost:3000
npm run build && npm run lint
```

原站內容擷取（在 repo 根目錄；由 `reference/original-site/` 產生 `frontend/content/pages/`）：

```bash
uv run scripts/extract_original.py
```

k8s 部署（在 repo 根目錄）：

```bash
kubectl apply -k deploy/k8s/overlays/local          # 部署全部資源
kubectl wait --for=condition=complete job/migrate   # 等 migration Job 完成後 backend 才更新
kubectl port-forward svc/postgres 5432:5432         # 本機開發時連叢集內的 DB
```

## 開發慣例

- **API 路徑**：統一以 `/api/v1/` 為前綴；語系以 query `lang`（預設 `tw`）傳遞，與原站一致。
- **頁面資料模型**：以「選單分類 / 頁面（slug）/ 語系內容」為核心，前端路由與原站 URL 結構對齊（如 `/about/about-about`）。
- **前端語系路由**：對外網址與原站相同（`/about/about-about?lang=tw`），由 `frontend/proxy.ts` 內部改寫成 `app/[lang]/...`；站內連結一律用 `localeHref()` 帶上 `?lang=`。
- **前端版面**：沿用原站 CSS（`public/css/`，Bootstrap 3），元件的 DOM 結構與 class 名稱需與原站一致；Next.js 16 有破壞性變更，寫碼前先查 `frontend/node_modules/next/dist/docs/`。
- **前端資料取得**：以 Server Components 呼叫後端 API；後端位址由環境變數 `NEXT_PUBLIC_API_BASE_URL` / `API_BASE_URL` 設定，不寫死。
- **設定與機密**：DB 連線字串等放 `.env`（不 commit），提供 `.env.example`。
- **TypeScript**：`strict: true`，避免 `any`；API 回應型別與後端 Pydantic schema 保持一致。
- **圖片與素材**：從原站取得的圖片放 `frontend/public/`，並保留原始檔名以利對照；目錄名含空白時改為小寫加連字號（如 `PROJECT SITES/` → `project-sites/`）。
- **Git**：主分支為 `master`（不是 `main`）。
- **Migration**：
  - 已套用的 migration 檔不再修改；autogenerate 產生後要人工檢查內容。
  - 部署時由獨立的 k8s Job 執行 `alembic upgrade head`，完成後才更新 backend；不在 app 啟動時或 initContainer 中跑。
  - schema 變更採 expand/contract（先加新的、程式切換、最後才移除舊的），讓新舊版 pod 可並存。
  - CI 需驗證：空 DB `upgrade head` → `alembic check` 無差異 → downgrade 可回退。
  - 破壞性變更（drop column/table）執行前先問我。
- **Pod 間連線**：frontend Server Components 用叢集內位址呼叫後端（`API_BASE_URL=http://backend:8000`）；瀏覽器經 ingress 的 `/api` 存取。DB 密碼放 k8s Secret，不 commit，只提供 `*.example`。

## 環境注意事項

- 本機目前未安裝 Node.js；前端開發前需先安裝（建議 Node 22 LTS，可用 `nvm` / `fnm`）。
- PostgreSQL 跑在 k8s 叢集內（StatefulSet + PVC），不另外裝在本機。
- 本機尚未安裝 k3s、kubectl 與 image 建置工具（Docker 或 nerdctl）；安裝需要 sudo，由我自行執行。
