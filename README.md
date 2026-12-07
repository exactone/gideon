# gideon — 基鼎科技官網

重現 https://www.act-gideon.com.tw/ 的公司網站（繁中 / 英文 / 簡中）。

- `backend/`：FastAPI + PostgreSQL（SQLAlchemy async、Alembic），提供選單與頁面內容 API
- `frontend/`：Next.js（App Router）+ TypeScript，沿用原站版面與 CSS
- `deploy/`：Docker image 建置腳本與 k3s 用的 Kustomize manifest
- `docs/site-inventory.md`：原站盤點

開發指令見 [`CLAUDE.md`](CLAUDE.md) 的「常用指令」；部署與密碼管理見 [`docs/deploy.md`](docs/deploy.md)。
