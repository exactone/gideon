import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 產生精簡的 server.js 與所需 node_modules，供 Docker image 使用
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // 關閉 metadata 串流：title、canonical、hreflang 一律輸出在 <head>。
  // 預設會把 Googlebot 視為能執行 JS 的爬蟲而改放 <body>，但 Google 只採用 <head> 內的 canonical。
  htmlLimitedBots: /.*/,
};

export default nextConfig;
