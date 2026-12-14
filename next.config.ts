import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Cloudflareで画像の最適化を使うには別の設定（Images）が要るため、最適化しない
    unoptimized: true,
  },
};

export default nextConfig;

// npm run devでも、D1などCloudflareのバインディングを使えるようにする
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
