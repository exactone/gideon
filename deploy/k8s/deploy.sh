#!/usr/bin/env bash
# 依序部署：DB → migrate Job（alembic upgrade head + seed）→ backend / frontend / ingress。
# 用法：deploy/k8s/deploy.sh [overlay=local] [image tag=目前 git commit]
set -euo pipefail

cd "$(dirname "$0")"
OVERLAY="overlays/${1:-local}"
TAG="${2:-$(git rev-parse --short HEAD)}"
NS=gideon

render() {
  # base 裡的 image tag 是 :dev，部署時換成實際建置的 tag，讓 Deployment 會滾動更新
  kubectl kustomize "$OVERLAY" | sed -E "s#image: (gideon-(backend|frontend)):dev#image: \1:${TAG}#"
}

echo "==> DB（overlay=$OVERLAY, tag=$TAG）"
render | kubectl apply -f - -l gideon/stage=db
kubectl -n "$NS" rollout status statefulset/postgres --timeout=180s

echo "==> migrate Job"
kubectl -n "$NS" delete job migrate --ignore-not-found --wait=true
render | kubectl apply -f - -l gideon/stage=migrate
if ! kubectl -n "$NS" wait --for=condition=complete job/migrate --timeout=300s; then
  kubectl -n "$NS" logs job/migrate --all-containers --tail=50 || true
  echo "migrate Job 失敗，未更新 backend / frontend" >&2
  exit 1
fi

echo "==> backend / frontend / ingress"
render | kubectl apply -f - -l gideon/stage=app
kubectl -n "$NS" rollout status deployment/backend --timeout=180s
kubectl -n "$NS" rollout status deployment/frontend --timeout=180s
