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
  // batchにするのは、途中で失敗してもデータが半端に消えないようにするためと、
  // 無料プランの上限（1回の実行で50回まで）に、何文あっても1回と数えられるため
  await db.batch(toReplaceSql(data).map((sql) => db.prepare(sql)));
  return { logs: data.logs.length, inquiries: data.inquiries.length };
}
