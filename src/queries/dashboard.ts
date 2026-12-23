import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { summarize } from "@/lib/dashboard";
import { DEMO_DAYS } from "@/lib/dummy-data";
import { shopCalendar } from "@/lib/shop-calendar";
import type { Dashboard, LogRow } from "@/types/dashboard";

export async function getDashboard(): Promise<Dashboard> {
  const now = new Date();
  // 期間は日本時間の日付で区切るので、1日多めに読む。期間外の行はsummarizeが除く
  const since = new Date(now.getTime() - (DEMO_DAYS + 1) * 24 * 60 * 60 * 1000);
  const { results } = await getCloudflareContext()
    .env.DB.prepare(
      "SELECT category, result, started_at FROM conversation_logs WHERE started_at >= ?1",
    )
    .bind(since.toISOString())
    .all<LogRow>();
  return summarize(results, now, DEMO_DAYS, shopCalendar);
}
