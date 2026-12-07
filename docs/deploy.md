# 部署操作手冊

本文件說明如何把基鼎官網（frontend / backend / PostgreSQL）部署到 k3s，以及資料庫密碼放在哪裡、怎麼搬到另一台機器、怎麼更換。

## 架構

```
瀏覽器 ──► Traefik Ingress（k3s 內建，node 的 80 port）
             ├─ /api/* ──► Service backend:8000  ──► Deployment backend（FastAPI）
             └─ /*     ──► Service frontend:3000 ──► Deployment frontend（Next.js）
                                                        │ API_BASE_URL=http://backend:8000
backend / migrate Job ──► Service postgres:5432 ──► StatefulSet postgres（PVC 5Gi，local-path）
```

- 全部資源都在 namespace `gideon`。
- manifest 位於 `deploy/k8s/`（Kustomize）：`base/` 是共用定義，`overlays/local/` 給本機或一般 VM 上的 k3s，`overlays/cloud/` 是雲端骨架（尚未使用）。
- 每個資源都有 label `gideon/stage`（`db` / `migrate` / `app`），`deploy/k8s/deploy.sh` 依這個順序部署：
  1. `db`：namespace、Secret、Postgres，等 Postgres ready
  2. `migrate`：刪掉舊的 `migrate` Job 再重建，執行 `alembic upgrade head` → `python -m app.seed`，等它完成
  3. `app`：backend、frontend、ingress，等 rollout 完成

  migrate Job 失敗時會印出 log 並停止，不會更新 backend / frontend。

## 前置需求

| 項目 | 檢查方式 | 備註 |
| --- | --- | --- |
| k3s | `kubectl get nodes` 顯示 `Ready` | |
| kubeconfig | `echo $KUBECONFIG` → `~/.kube/config` | 寫在 `~/.bashrc`（`~/.profile` 只在登入時載入，一般終端機讀不到）；非互動 shell（例如 Claude）需自行加 `KUBECONFIG=~/.kube/config`。`kubectl`、`deploy.sh` 不要加 sudo |
| Docker | `docker ps` 不出現 permission denied | 加入 `docker` 群組後要**重新登入**才生效 |
| sudo | | 把 image 匯入 k3s（`k3s ctr images import`）需要 |

---

## 機密（密碼）放在哪裡

**唯一需要保密的是 PostgreSQL 的帳號密碼。** 它會出現在下列檔案，這些檔案都已列在 `.gitignore`，**絕對不要 commit**：

| 檔案 | 用途 | 內容 | 範本（有 commit） |
| --- | --- | --- | --- |
| `deploy/k8s/overlays/local/secret.env` | **正式來源**。部署時由 Kustomize `secretGenerator` 轉成 k8s Secret `postgres` | `POSTGRES_USER`、`POSTGRES_PASSWORD` | `secret.example.env` |
| `backend/.env` | 只給本機開發 / pytest 用（透過 port-forward 連叢集內 DB） | `DATABASE_URL`、`TEST_DATABASE_URL`（內含同一組帳密） | `backend/.env.example` |
| `frontend/.env.local`（選用） | 本機開發時指定後端位址，**不含機密** | `API_BASE_URL` | `frontend/.env.example` |

- k8s 內的 backend 與 migrate Job **不讀** `backend/.env`：它們從 Secret `postgres` 取得帳密，在 manifest 裡組成 `DATABASE_URL`。
- 兩個檔案的權限請設為只有自己可讀：`chmod 600 deploy/k8s/overlays/local/secret.env backend/.env`。
- 密碼請用 URL 安全字元（英數、`-`、`_`），因為它會被直接放進連線字串；下面的產生方式符合這個要求。

### secret.env 格式

```env
POSTGRES_USER=gideon
POSTGRES_PASSWORD=<隨機密碼>
```

### backend/.env 格式

```env
DATABASE_URL=postgresql+psycopg://gideon:<同一組密碼>@localhost:5432/gideon
TEST_DATABASE_URL=postgresql+psycopg://gideon:<同一組密碼>@localhost:5432/gideon_test
```

### ⚠️ 密碼只在 Postgres 第一次初始化時生效

`POSTGRES_PASSWORD` 只在 PVC 是空的、Postgres **第一次啟動**時用來建立帳號。之後就算改了 `secret.env` 再部署，資料庫裡的密碼也**不會**跟著變，backend 會因此連不上。要換密碼請照下面「更換密碼」的步驟。

---

## 第一次部署（全新機器）

```bash
cd ~/github/gideon

# 1. 產生密碼並建立 secret.env
PW=$(python3 -c "import secrets; print(secrets.token_urlsafe(24))")
printf 'POSTGRES_USER=gideon\nPOSTGRES_PASSWORD=%s\n' "$PW" > deploy/k8s/overlays/local/secret.env
chmod 600 deploy/k8s/overlays/local/secret.env

# 2.（要在這台機器開發才需要）建立 backend/.env
printf 'DATABASE_URL=postgresql+psycopg://gideon:%s@localhost:5432/gideon\nTEST_DATABASE_URL=postgresql+psycopg://gideon:%s@localhost:5432/gideon_test\n' "$PW" "$PW" > backend/.env
chmod 600 backend/.env
unset PW

# 3. 把密碼存進密碼管理器（見下一節），之後搬機器或重建時要用

# 4. 建置 image 並匯入 k3s（tag 為目前的 git commit，請先 commit）
deploy/build-images.sh

# 5. 依序部署
deploy/k8s/deploy.sh local
```

要在這台機器跑 pytest，另外建一次測試資料庫（只需做一次）：

```bash
kubectl -n gideon exec postgres-0 -- sh -c 'psql -U "$POSTGRES_USER" -d gideon -c "CREATE DATABASE gideon_test"'
```

## 日常更新部署

```bash
git commit ...                    # image tag 取自 git commit，未 commit 的修改不會換新 tag
deploy/build-images.sh            # 建置並匯入 gideon-backend:<commit>、gideon-frontend:<commit>
deploy/k8s/deploy.sh local        # migrate Job 完成後才滾動更新 backend / frontend
```

兩個腳本都可以指定 tag：`deploy/build-images.sh <tag>`、`deploy/k8s/deploy.sh local <tag>`。

## 驗證

```bash
kubectl -n gideon get pods                 # postgres / backend / frontend 都是 Running，migrate 是 Completed
kubectl -n gideon logs job/migrate --all-containers
curl -s http://localhost/api/v1/health     # {"status":"ok"}
curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost/about/about-about?lang=tw'   # 200
curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost/nope'                         # 404
```

從其他電腦連線（同一個 Tailscale 網路）：`http://bonzo-ai.taila0eb7c.ts.net/`。

## 回滾

```bash
deploy/k8s/deploy.sh local <舊的 commit>   # 該 tag 的 image 必須還在 k3s 裡（k3s crictl images | grep gideon）
```

- 部署舊版時 migrate Job 仍會執行 `alembic upgrade head`；舊版的 migration 較少，不會降版 schema。
- 依 expand/contract 原則，新版 schema 應能讓舊版程式運作。真的需要 `alembic downgrade` 時，**先確認內容再手動執行**，不要放進自動流程。

---

## 搬運密碼到另一台機器

密碼**不進 git**，所以換機器或重新 clone repo 後需要重建 `secret.env`（和 `backend/.env`）。依情況擇一：

### A. 從密碼管理器重建（建議）

第一次部署時把 `POSTGRES_PASSWORD` 存進密碼管理器（例如 Bitwarden、1Password）。到新機器後照「第一次部署」的格式手動建立兩個檔案，並 `chmod 600`。

### B. 從正在運作的叢集讀回來

```bash
kubectl -n gideon get secret postgres -o jsonpath='{.data.POSTGRES_PASSWORD}' | base64 -d; echo
```

### C. 用 SSH / Tailscale 直接複製檔案

```bash
scp deploy/k8s/overlays/local/secret.env  <新主機>:~/github/gideon/deploy/k8s/overlays/local/
scp backend/.env                          <新主機>:~/github/gideon/backend/
ssh <新主機> 'chmod 600 ~/github/gideon/deploy/k8s/overlays/local/secret.env ~/github/gideon/backend/.env'
```

**不要**用 Email、聊天軟體、雲端硬碟共用連結或 git 傳送密碼。

### 新機器要沿用舊密碼嗎？

- **新機器是全新的資料庫**（PVC 是空的，資料由 seed 匯入）：用舊密碼或產生新密碼都可以，因為 Postgres 第一次啟動時才會用它建帳號。
- **要把舊資料庫的資料搬過去**：見下一節。用 `pg_dump` 匯出的資料不含帳號密碼，所以新機器一樣可以用新密碼。

## 搬移 / 備份資料庫資料

目前內容都能由 `backend/seed_data/` 重建，所以搬機器時通常不需要搬資料。之後如果資料庫裡有 seed 以外的資料（例如後台編輯的內容），再用下面的方式：

```bash
# 舊機器：匯出
kubectl -n gideon exec postgres-0 -- sh -c 'pg_dump -U "$POSTGRES_USER" -Fc gideon' > gideon.dump

# 新機器：先 deploy.sh 建好空的 DB 與 schema，再匯入（--clean 會先刪掉同名物件）
kubectl -n gideon exec -i postgres-0 -- sh -c 'pg_restore -U "$POSTGRES_USER" -d gideon --clean --if-exists' < gideon.dump
```

dump 檔含網站資料，傳輸方式比照密碼，用完就刪除。

## 更換密碼

因為密碼只在第一次初始化時生效，所以要**先改資料庫，再改 Secret**：

```bash
NEW=$(python3 -c "import secrets; print(secrets.token_urlsafe(24))")

# 1. 在資料庫裡改密碼（容器內用本機 socket 連線，不需要舊密碼）
kubectl -n gideon exec postgres-0 -- sh -c "psql -U \"\$POSTGRES_USER\" -d gideon -c \"ALTER USER \$POSTGRES_USER PASSWORD '$NEW'\""

# 2. 更新 secret.env 與 backend/.env 中的密碼（手動編輯或用 sed）

# 3. 重新部署：會更新 Secret，並重跑 migrate Job
deploy/k8s/deploy.sh local

# 4. backend 的環境變數只在 pod 啟動時讀取，若 image 沒變需手動重啟
kubectl -n gideon rollout restart deployment/backend

# 5. 更新密碼管理器中的紀錄
unset NEW
```

---

## 疑難排解

| 症狀 | 可能原因 | 處理 |
| --- | --- | --- |
| `kubectl kustomize` 報 `secret.env: no such file` | 還沒建立 `secret.env` | 照「機密」一節建立 |
| pod 狀態 `ErrImagePull` / `ImagePullBackOff` | image 沒匯入 k3s，或 tag 不同 | 重跑 `deploy/build-images.sh`；`sudo k3s crictl images \| grep gideon` 確認 |
| migrate Job 失敗，log 有 `password authentication failed` | `secret.env` 的密碼和資料庫實際的密碼不同 | 改回原密碼，或照「更換密碼」處理 |
| backend 一直不 Ready | `/api/v1/health` 連不到 DB | `kubectl -n gideon logs deploy/backend` |
| 頁面顯示正常但狀態碼都是 200 | frontend 連不到 backend 的頁面清單（proxy 會放行） | 確認 backend Ready、`API_BASE_URL` 正確 |
| `docker: permission denied` | 加入 docker 群組後尚未重新登入 | 登出再登入 |
| `error loading config file "/etc/rancher/k3s/k3s.yaml": permission denied` | 沒設定 `KUBECONFIG`，kubectl 改讀只有 root 能讀的原始設定檔 | `export KUBECONFIG=~/.kube/config`，並寫進 `~/.bashrc`；不要用 sudo 繞過 |
| pod `CreateContainerConfigError`，describe 顯示 `runAsNonRoot and image has non-numeric user` | Dockerfile 的 `USER` 是使用者名稱，k8s 無法確認不是 root | `USER` 改用數字 UID（backend `10001`、frontend `1000`），重建 image 再部署 |

## 正式網址與搜尋引擎（SEO）

frontend 依環境變數 `SITE_URL`（網站正式網址）決定是否開放搜尋引擎收錄：

| `SITE_URL` | `/robots.txt` | `/sitemap.xml` | 頁面 `<head>` |
| --- | --- | --- | --- |
| 留空（預設） | `Disallow: /`，禁止收錄 | 空的 | 不輸出 canonical / hreflang |
| `https://www.example.com.tw` | 允許收錄（`/api/` 除外），並指向 sitemap | 三語系所有頁面，附各語系對應網址 | canonical 指向帶 `?lang=` 的網址，並列出三語系的 hreflang 與 `x-default`（繁中） |

- 設定位置：`deploy/k8s/overlays/local/frontend-site-url.yaml`。**等網域綁定、HTTPS 可以正常連線之後**再填入，然後執行 `deploy/k8s/deploy.sh local`。
- 在請求時才讀取，改網址不必重建 image；但 robots / sitemap / metadata 有數分鐘快取，改完後最晚數分鐘生效。
- 頁面清單來自 `/api/v1/pages`，新增頁面（seed 匯入）後會自動出現在 sitemap。
- 上線後到 Google Search Console 新增網域資源、用 DNS TXT 驗證，再提交 `https://<網域>/sitemap.xml`。

驗證：

```bash
curl -s http://localhost/robots.txt
curl -s http://localhost/sitemap.xml | head -20
curl -s 'http://localhost/about/about-about?lang=en' | grep -o '<link rel="\(canonical\|alternate\)"[^>]*>'
```

## 雲端（尚未使用）

`deploy/k8s/overlays/cloud/` 只是骨架：image 改從 registry 拉取，`secret.env` 放在同一個 overlay 目錄（同樣不 commit）。若改接託管 DB，需要從 base 移除 postgres，並讓 backend 的連線主機改指向託管 DB；屆時再補上這部分的步驟。
