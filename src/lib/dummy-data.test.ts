import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { createCalendar, replyDue, toJst } from "@/lib/business-days";
import { CATEGORIES } from "@/lib/categories";
import { generateDummyData, toReplaceSql } from "@/lib/dummy-data";

type Holidays = { closedDays: { date: string }[] };
const holidays = JSON.parse(
  readFileSync(join(import.meta.dirname, "../data/holidays.json"), "utf8"),
) as Holidays;
const calendar = createCalendar(holidays.closedDays.map((d) => d.date));
const products = [
  {
    id: "PF-001",
    name: "スビンコットン クルーネックTシャツ",
    colors: ["ホワイト", "ブラック"],
    sizes: ["S", "M"],
  },
];
const now = new Date("2026-12-16T03:00:00Z");
const data = generateDummyData({ now, days: 30, calendar, products });

describe("ダミーデータ", () => {
  it("同じ日に作れば同じ中身になる", () => {
    assert.deepEqual(
      generateDummyData({ now, days: 30, calendar, products }),
      data,
    );
  });

  it("直近30日分で、今より後の会話はない", () => {
    const first = toJst(new Date(data.logs[0]!.started_at)).dateKey;
    assert.equal(first, "2026-11-17");
    assert.ok(
      data.logs.every((l) => Date.parse(l.started_at) <= now.getTime()),
    );
    assert.ok(
      data.logs.length > 300 && data.logs.length < 700,
      String(data.logs.length),
    );
  });

  it("ボットで解決する割合は、それらしい範囲（6〜9割）", () => {
    const rate =
      data.logs.filter((l) => l.result === "resolved").length /
      data.logs.length;
    assert.ok(rate > 0.6 && rate < 0.9, String(rate));
  });

  it("引き継いだ会話ごとに問い合わせがあり、分類は引き継げるものだけ", () => {
    const handedOff = data.logs.filter((l) => l.result === "handed_off");
    assert.equal(data.inquiries.length, handedOff.length);
    assert.ok(data.inquiries.every((q) => CATEGORIES[q.category].handoff));
  });

  it("受付番号は受付日ごとの連番で、返答期限はルールどおり", () => {
    assert.equal(
      new Set(data.inquiries.map((q) => q.id)).size,
      data.inquiries.length,
    );
    for (const q of data.inquiries) {
      assert.match(q.id, /^Q-\d{6}-\d{3}$/);
      assert.equal(
        q.id.slice(2, 8),
        toJst(new Date(q.received_at)).dateKey.slice(2).replaceAll("-", ""),
      );
      assert.equal(q.due_at, replyDue(calendar, new Date(q.received_at)).dueAt);
    }
  });

  it("期限から2日以上たった問い合わせは、すべて対応済み", () => {
    const old = data.inquiries.filter(
      (q) => Date.parse(q.due_at) < now.getTime() - 2 * 24 * 60 * 60 * 1000,
    );
    assert.ok(old.length > 0 && old.every((q) => q.status === "done"));
  });

  it("項目の組み合わせがDBの決まりに合う", () => {
    for (const q of data.inquiries) {
      assert.equal(q.hold_reason !== null, q.status === "on_hold", q.id);
      assert.equal(q.contact_record !== null, q.status === "done", q.id);
      assert.equal(
        q.product_id !== null,
        q.category === "stock" || q.category === "restock",
        q.id,
      );
      assert.equal(
        q.preferred_time !== null,
        q.contact_method === "phone",
        q.id,
      );
      assert.ok(
        q.contact_value.endsWith("@example.com") ||
          q.contact_value.startsWith("090-0000-"),
        q.id,
      );
    }
  });

  it("SQLは消してから入れ直し、'をエスケープする", () => {
    const sql = toReplaceSql({
      logs: [],
      inquiries: [{ ...data.inquiries[0]!, staff_memo: "O'Brien" }],
    });
    assert.equal(sql[0], "DELETE FROM inquiries;");
    assert.ok(sql.at(-1)!.includes("'O''Brien'"));
  });
});
