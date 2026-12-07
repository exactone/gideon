#!/usr/bin/env bash
# 建置 backend / frontend image，並匯入 k3s（k3s 使用自己的 containerd，看不到 Docker 的 image）。
# 用法：deploy/build-images.sh [tag=目前 git commit]；匯入步驟需要 sudo。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TAG="${1:-$(git -C "$ROOT" rev-parse --short HEAD)}"

docker build -t "gideon-backend:${TAG}" "$ROOT/backend"
docker build -t "gideon-frontend:${TAG}" "$ROOT/frontend"
docker save "gideon-backend:${TAG}" "gideon-frontend:${TAG}" | sudo k3s ctr images import -
echo "已匯入 gideon-backend:${TAG}、gideon-frontend:${TAG}；接著執行 deploy/k8s/deploy.sh local ${TAG}"
