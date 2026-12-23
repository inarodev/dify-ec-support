// デモのデータを、毎日決まった時間に初期状態（その日を基準にしたダミーの会話ログと問い合わせ）に戻す。
// worker.tsのscheduled（Cron Triggers）から呼ぶ
import { products } from "@/lib/catalog";
import { DEMO_DAYS, generateDummyData, toReplaceSql } from "@/lib/dummy-data";
import { shopCalendar } from "@/lib/shop-calendar";

export async function resetDemoData(db: D1Database, now = new Date()) {
  const data = generateDummyData({
    now,
    days: DEMO_DAYS,
    calendar: shopCalendar,
    products,
  });
  // batchは、全部成功するか全部取り消されるか（途中で失敗してもデータが半端に消えない）。
  // また、何文あっても1回の問い合わせとして数えられる（無料プランは1回の実行で50回までのため）
  await db.batch(toReplaceSql(data).map((sql) => db.prepare(sql)));
  return { logs: data.logs.length, inquiries: data.inquiries.length };
}
