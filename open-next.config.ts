import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// ISRなどのキャッシュは使わないので、既定の設定のままにする
export default defineCloudflareConfig();
