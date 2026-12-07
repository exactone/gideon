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

## 目錄結構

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
│   │   ├── db.py           # engine / session / Depends
│   │   └── seed.py         # 把 seed_data/ 匯入 DB（upsert，可重複執行）
│   ├── alembic/            # migrations
│   ├── seed_data/          # 選單 menu.json 與各語系頁面 JSON（由 scripts/extract_original.py 產生）
│   ├── tests/              # pytest，使用獨立的 gideon_test 資料庫
│   └── Dockerfile
├── frontend/               # Next.js + TypeScript
│   ├── app/                # app/[lang]/...；not-found-404/ 供 proxy 回 404 狀態碼
│   ├── components/
│   ├── lib/                # api.ts（API client、型別）、site.ts（不入庫的固定資料）
│   ├── proxy.ts            # ?lang= 改寫成 /[lang]/...，不存在的頁面改寫到 404 路由
│   ├── public/             # 靜態圖片（logo、banner）
│   └── Dockerfile
└── deploy/
    ├── build-images.sh     # docker build 兩個 image 並匯入 k3s（需 sudo）
    └── k8s/                # Kustomize，namespace 為 gideon
        ├── deploy.sh       # 依序部署：DB → migrate Job → backend / frontend / ingress
        ├── base/           # postgres（StatefulSet+PVC）、backend（Deployment+migrate Job）、frontend、ingress
        └── overlays/
            ├── local/      # 本機 / VM 上的 k3s，DB 在叢集內；secret.env 不 commit
            └── cloud/      # 雲端骨架（尚未使用），可改接託管 DB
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

原站內容擷取（在 repo 根目錄；由 `reference/original-site/` 產生 `backend/seed_data/pages/`，再由 seed 匯入 DB）：

```bash
uv run scripts/extract_original.py
```

k8s 部署（在 repo 根目錄；完整步驟、密碼存放與搬運見 `docs/deploy.md`）：

```bash
deploy/build-images.sh                              # 建 image（tag = git commit）並匯入 k3s，需 sudo
deploy/k8s/deploy.sh local                          # DB → migrate Job（upgrade + seed）→ app，依序部署
kubectl -n gideon port-forward svc/postgres 5432:5432   # 本機開發時連叢集內的 DB
```

- `KUBECONFIG` 設定在 `~/.bashrc`；Claude 的非互動 shell 不會載入它，執行 kubectl 時需加 `KUBECONFIG=~/.kube/config`。`kubectl`、`deploy.sh` 一律不加 sudo。
- Dockerfile 的 `USER` 必須用數字 UID（manifest 設了 `runAsNonRoot: true`，用名稱會無法啟動）。
- 各 manifest 以 label `gideon/stage`（`db` / `migrate` / `app`）分組，`deploy.sh` 依此控制部署順序。

本機開發流程（後端 `.env` 參考 `backend/.env.example`，前端參考 `frontend/.env.example`）：

```bash
kubectl -n gideon port-forward svc/postgres 5432:5432   # 另開一個終端機
cd backend && uv run alembic upgrade head && uv run python -m app.seed && uv run fastapi dev app/main.py
cd frontend && npm run dev
```

## 開發慣例

- **API 路徑**：統一以 `/api/v1/` 為前綴；語系以 query `lang`（預設 `tw`）傳遞，與原站一致。
- **頁面資料模型**：以「選單分類 / 頁面（slug）/ 語系內容」為核心，前端路由與原站 URL 結構對齊（如 `/about/about-about`）。
- **前端語系路由**：對外網址與原站相同（`/about/about-about?lang=tw`），由 `frontend/proxy.ts` 內部改寫成 `app/[lang]/...`；站內連結一律用 `localeHref()` 帶上 `?lang=`。
- **前端版面**：沿用原站 CSS（`public/css/`，Bootstrap 3），元件的 DOM 結構與 class 名稱需與原站一致；Next.js 16 有破壞性變更，寫碼前先查 `frontend/node_modules/next/dist/docs/`。
- **前端資料取得**：以 Server Components 呼叫後端 API（`lib/api.ts`），後端位址由 `API_BASE_URL` 設定，不寫死。
  - 讀資料前先 `await connection()` 並包在 `<Suspense>` 內，讓 `next build` 不需要連到後端；API 結果用 `"use cache"` + `cacheLife("minutes")` 快取。
  - 頁面在串流開始後呼叫 `notFound()` 只能回 200，所以 404 狀態碼由 `proxy.ts` 先比對 `/api/v1/pages` 清單決定。
- **後端 API**：`/api/v1/menu`、`/api/v1/pages`、`/api/v1/page?path=`（首頁為 `/`），JSON 欄位用 camelCase，與 `frontend/lib/api.ts` 的型別一致。
- **設定與機密**：DB 密碼的正式來源是 `deploy/k8s/overlays/local/secret.env`，本機開發用 `backend/.env`；兩者都不 commit，只提供範本，細節見 `docs/deploy.md`。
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

- PostgreSQL 跑在 k8s 叢集內（StatefulSet + PVC），不另外裝在本機。
- k3s、kubectl、Docker、Node 22 已安裝；Docker 需要在加入 `docker` 群組後重新登入的 shell 中才能使用。把 image 匯入 k3s（`k3s ctr images import`）需要 sudo，由我自行執行。
