import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createCalendar } from "@/lib/business-days";
import { summarize } from "@/lib/dashboard";

const calendar = createCalendar(["2026-12-14"]); // 月曜を休業日にしておく
const now = new Date("2026-12-16T03:00:00Z"); // 12月16日（水）12時（日本時間）

describe("ダッシュボードの集計", () => {
  const rows = [
    {
      category: "faq",
      result: "resolved" as const,
      started_at: "2026-12-16T01:30:00Z",
    }, // 16日10:30（営業時間内）
    {
      category: "faq",
      result: "resolved" as const,
      started_at: "2026-12-15T12:00:00Z",
    }, // 15日21:00（時間外）
    {
      category: "order_change",
      result: "handed_off" as const,
      started_at: "2026-12-14T02:00:00Z",
    }, // 休業日の11時
    {
      category: "stock",
      result: "handed_off" as const,
      started_at: "2026-12-10T02:00:00Z",
    }, // 期間外
    {
      category: "unknown",
      result: "resolved" as const,
      started_at: "2026-12-16T01:00:00Z",
    }, // 分類が不明
  ];
  const d = summarize(rows, now, 3, calendar);

  it("期間外の行と分類が不明な行は数えず、解決の割合を出す", () => {
    assert.equal(d.from, "2026-12-14");
    assert.equal(d.to, "2026-12-16");
    assert.deepEqual([d.total, d.resolved, d.handedOff], [3, 2, 1]);
    assert.equal(d.resolvedRate, 2 / 3);
  });

  it("営業時間外：平日10時〜18時以外と休業日", () => {
    assert.equal(d.afterHours, 2);
  });

  it("日別は0件の日も並べ、時間帯は日本時間で数える", () => {
    assert.deepEqual(
      d.daily.map((x) => [x.label, x.resolved, x.handedOff]),
      [
        ["12/14", 0, 1],
        ["12/15", 1, 0],
        ["12/16", 1, 0],
      ],
    );
    assert.equal(d.hourly[21].resolved, 1);
    assert.equal(d.hourly[11].handedOff, 1);
  });

  it("分類別は件数の多い順", () => {
    assert.deepEqual(
      d.byCategory.map((x) => [x.code, x.resolved, x.handedOff]),
      [
        ["faq", 2, 0],
        ["order_change", 0, 1],
      ],
    );
  });

  it("会話がなければ割合はnull", () => {
    assert.equal(summarize([], now, 7, calendar).resolvedRate, null);
  });
});
