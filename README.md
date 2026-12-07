# gideon — 基鼎科技官網

重現 https://www.act-gideon.com.tw/ 的公司網站（繁中 / 英文 / 簡中）。

- `backend/`：FastAPI + PostgreSQL（SQLAlchemy async、Alembic），提供選單與頁面內容 API
- `frontend/`：Next.js（App Router）+ TypeScript，沿用原站版面與 CSS
- `deploy/`：Docker image 建置腳本與 k3s 用的 Kustomize manifest
- `docs/site-inventory.md`：原站盤點

```
瀏覽器 ──► k3s Ingress（主機的 80 port）
             ├─ /api/* ──► backend（FastAPI）──► postgres（叢集內，資料存在 PVC）
             └─ /*     ──► frontend（Next.js）
```

---

## 部署步驟（從 clone 到網站上線）

以下以一台全新的 **Ubuntu 22.04 / 24.04**（實體機或 VM 皆可）為例，所有服務都跑在這台機器的 k3s 裡。
建議至少 2 CPU、4 GB RAM、10 GB 可用磁碟空間，且**主機的 80 port 沒有被其他程式（例如 nginx、apache）佔用**。

### 步驟 1：安裝基本工具（git、Docker）

```bash
sudo apt update
sudo apt install -y git docker.io python3
sudo usermod -aG docker $USER
```

> ⚠️ 加入 `docker` 群組後，必須**登出再重新登入**（SSH 的話重新連線）才會生效。
> 重新登入後執行 `docker ps`，沒有出現 `permission denied` 就代表成功。

### 步驟 2：安裝 k3s（輕量版 Kubernetes）

```bash
curl -sfL https://get.k3s.io | sh -
```

讓目前的使用者可以直接用 `kubectl`（不用每次都加 sudo）：

```bash
mkdir -p ~/.kube
sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config
sudo chown $USER:$USER ~/.kube/config
chmod 600 ~/.kube/config
echo 'export KUBECONFIG="$HOME/.kube/config"' >> ~/.bashrc
export KUBECONFIG=~/.kube/config
```

> 寫進 `~/.bashrc` 是為了讓之後開的每個終端機都會自動設定。不要寫在 `~/.profile`：它只在登入時載入，
> 桌面開的終端機視窗或 tmux 通常不會讀到，`kubectl` 就會出現 `k3s.yaml: permission denied`。

確認 k3s 正常：

```bash
kubectl get nodes        # STATUS 顯示 Ready 即可（剛裝好可能要等 30 秒左右）
```

### 步驟 3：下載專案

```bash
mkdir -p ~/github && cd ~/github
git clone https://github.com/<帳號>/gideon.git
cd gideon
```

> 之後的指令都在 `~/github/gideon`（repo 根目錄）執行。

### 步驟 4：設定資料庫密碼

資料庫密碼**不放在 git 裡**，第一次部署時要自己產生一組：

```bash
PW=$(python3 -c "import secrets; print(secrets.token_urlsafe(24))")
printf 'POSTGRES_USER=gideon\nPOSTGRES_PASSWORD=%s\n' "$PW" > deploy/k8s/overlays/local/secret.env
chmod 600 deploy/k8s/overlays/local/secret.env
echo "資料庫密碼：$PW"    # 請把這組密碼存進密碼管理器，之後搬機器或重建時會用到
unset PW
```

> 這組密碼只在資料庫**第一次建立**時生效，之後不要直接修改 `secret.env`，否則網站會連不上資料庫。
> 要換密碼請照 [`docs/deploy.md`](docs/deploy.md) 的「更換密碼」一節操作。

### 步驟 5：建置 Docker image 並匯入 k3s

```bash
deploy/build-images.sh
```

- 第一次會下載 Python / Node 基底 image 與套件，需要幾分鐘。
- 最後一步會要求輸入 **sudo 密碼**（把 image 匯入 k3s 需要權限）。
- image 的 tag 是目前的 git commit（例如 `gideon-backend:24b0082`）。

### 步驟 6：部署到 k3s

```bash
deploy/k8s/deploy.sh local
```

這個腳本會依序：

1. 建立資料庫（PostgreSQL）並等它啟動完成
2. 執行一次性的 migrate Job：建立資料表，並匯入網站內容（選單、各語系頁面）
3. 啟動 backend、frontend 與 ingress

> ⚠️ `deploy.sh` 用自己的帳號執行，**不要加 `sudo`**。整個流程只有步驟 5 匯入 image 那一步需要 sudo（腳本會自己詢問密碼）。

全部完成時不會有錯誤訊息，最後會顯示 `successfully rolled out`。

### 步驟 7：確認網站正常

```bash
kubectl -n gideon get pods
```

應該看到 `postgres-0`、`backend-…`、`frontend-…` 都是 `Running`，`migrate-…` 是 `Completed`。

```bash
curl -s http://localhost/api/v1/health                                                   # {"status":"ok"}
curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost/about/about-about?lang=tw'   # 200
```

接著用瀏覽器開啟：

- 本機：http://localhost/
- 其他電腦：`http://<這台主機的 IP>/`（用 `hostname -I` 查 IP）

> 從其他電腦連不到時，檢查防火牆是否擋住 80 port；使用 ufw 的話執行 `sudo ufw allow 80/tcp`。

語系用網址參數切換：`?lang=tw`（繁中，預設）、`?lang=en`（英文）、`?lang=cn`（簡中）。

🎉 到這裡網站就部署完成了。

---

## 之後要更新網站

```bash
cd ~/github/gideon
git pull                         # 取得最新程式碼
deploy/build-images.sh           # 重新建置 image（需要 sudo 密碼）
deploy/k8s/deploy.sh local       # 更新資料表與內容後，滾動更新網站
```

> image tag 取自 git commit：本機有修改但還沒 commit 的話，不會產生新的 tag，網站也不會更新。

## 常見問題

| 症狀 | 處理 |
| --- | --- |
| `docker: permission denied` | 加入 docker 群組後還沒重新登入；登出再登入 |
| `kubectl` 或 `deploy.sh` 出現 `error loading config file "/etc/rancher/k3s/k3s.yaml": permission denied` | 沒有設定 `KUBECONFIG`，kubectl 改讀只有 root 能讀的 k3s 原始設定檔。執行 `export KUBECONFIG=~/.kube/config`；若每開新終端機都會發生，確認步驟 2 的那一行有寫進 `~/.bashrc`（不是 `~/.profile`）。**不要用 sudo 繞過** |
| `kubectl` 顯示 `connection refused` | k3s 沒有在執行：`sudo systemctl status k3s` |
| `secret.env: no such file` | 還沒做步驟 4 |
| pod 狀態是 `ErrImagePull` / `ImagePullBackOff` | image 沒有匯入 k3s，重跑步驟 5 |
| pod 狀態是 `CreateContainerConfigError`（migrate Job 逾時 `timed out waiting for the condition`），`kubectl -n gideon describe pod <pod 名稱>` 顯示 `container has runAsNonRoot and image has non-numeric user` | Dockerfile 的 `USER` 寫成使用者名稱，k8s 無法確認不是 root 而拒絕啟動。`USER` 必須用數字 UID（目前 backend 是 `10001`、frontend 是 `1000`）；修改後重跑步驟 5、6 |
| migrate Job 失敗，log 出現 `password authentication failed` | `secret.env` 的密碼和資料庫實際的密碼不一樣，見 [`docs/deploy.md`](docs/deploy.md) |
| 瀏覽器打不開，但 `kubectl -n gideon get pods` 都正常 | 80 port 被其他程式佔用（`sudo ss -ltnp \| grep ':80 '`）或被防火牆擋住 |

查看各元件的 log：

```bash
kubectl -n gideon logs job/migrate --all-containers
kubectl -n gideon logs deploy/backend
kubectl -n gideon logs deploy/frontend
```

## 更多文件

- [`docs/deploy.md`](docs/deploy.md)：部署細節、回滾、密碼搬運與更換、資料庫備份
- [`CLAUDE.md`](CLAUDE.md)：開發指令與專案慣例（本機開發流程、測試、migration 規則）
- [`docs/site-inventory.md`](docs/site-inventory.md)：原站盤點
