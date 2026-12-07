# syntax=docker/dockerfile:1
# 基鼎官網前端（Next.js standalone）。build 時不需要後端，資料於請求時才取得。

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# 用數字 UID（node 使用者 = 1000）：k8s 的 runAsNonRoot 無法從使用者名稱判斷是否為 root
USER 1000
EXPOSE 3000
CMD ["node", "server.js"]
