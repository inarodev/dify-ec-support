import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  async redirects() {
    return [
      { source: "/admin", destination: "/admin/inquiries", permanent: false },
    ];
  },
};

export default nextConfig;

// npm run devでも、D1などCloudflareのバインディングを使えるようにする
initOpenNextCloudflareForDev();
