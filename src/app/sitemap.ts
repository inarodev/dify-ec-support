import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  // デモは全ページがnoindexなので、載せるページがない
  return [];
}
