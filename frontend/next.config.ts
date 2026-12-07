import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 產生精簡的 server.js 與所需 node_modules，供 Docker image 使用
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
