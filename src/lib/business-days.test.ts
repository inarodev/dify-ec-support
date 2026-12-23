// 実行：npm test（Node.jsの標準のテスト機能を使う）
// テストからは拡張子.tsまで書いてimportする（Node.jsがTypeScriptをそのまま読むため）
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  createCalendar,
  formatDateJa,
  isBusinessDay,
  isBusinessHours,
  replyDue,
  toJst,
} from "@/lib/business-days";

type Holidays = { closedDays: { date: string; name: string }[] };
const holidays = JSON.parse(
  readFileSync(join(import.meta.dirname, "../data/holidays.json"), "utf8"),
) as Holidays;
const calendar = createCalendar(holidays.closedDays.map((d) => d.date));

/** 日本時間の日時（例："2026-12-16 11:00"）をDateにする */
const jst = (value: string) => new Date(`${value.replace(" ", "T")}:00+09:00`);

describe("data/holidays.json", () => {
  it("日付が正しい形で、重複なく並んでいる", () => {
    const dates = holidays.closedDays.map((d) => d.date);
    for (const date of dates) assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(dates, [...new Set(dates)].sort());
  });
});

describe("営業日", () => {
  it("土日・祝日・振替休日・国民の休日・年末年始は休み", () => {
    assert.equal(isBusinessDay(calendar, "2026-12-19"), false); // 土曜
    assert.equal(isBusinessDay(calendar, "2026-05-06"), false); // 振替休日
    assert.equal(isBusinessDay(calendar, "2026-09-22"), false); // 国民の休日
    assert.equal(isBusinessDay(calendar, "2026-12-29"), false); // 年末年始
    assert.equal(isBusinessDay(calendar, "2027-01-11"), false); // 成人の日
    assert.equal(isBusinessDay(calendar, "2026-12-16"), true); // 水曜
  });

  it("営業時間は平日10時〜18時", () => {
    assert.equal(isBusinessHours(calendar, jst("2026-12-16 09:59")), false);
    assert.equal(isBusinessHours(calendar, jst("2026-12-16 10:00")), true);
    assert.equal(isBusinessHours(calendar, jst("2026-12-16 17:59")), true);
    assert.equal(isBusinessHours(calendar, jst("2026-12-16 18:00")), false);
  });

  it("UTCの日付が前日でも、日本時間の日付で判定する", () => {
    assert.deepEqual(toJst(new Date("2026-12-15T15:00:00Z")), {
      dateKey: "2026-12-16",
      hour: 0,
      minute: 0,
    });
  });

  it("日付を「12月21日（月）」の形にする", () => {
    assert.equal(formatDateJa("2026-12-21"), "12月21日（月）");
  });
});

describe("返答期限（docs/test-questions.mdの日時）", () => {
  it("営業日の16時より前なら当日中", () => {
    const due = replyDue(calendar, jst("2026-12-16 11:00"));
    assert.equal(due.dueDate, "2026-12-16");
    assert.equal(due.label, "本日12月16日（水）中");
    assert.equal(due.dueAt, "2026-12-16T09:00:00.000Z"); // 日本時間の18時
    assert.equal(due.afterHours, false);
  });

  it("営業日でも朝の時間外なら当日中（ただし時間外の扱い）", () => {
    const due = replyDue(calendar, jst("2026-12-16 08:00"));
    assert.equal(due.dueDate, "2026-12-16");
    assert.equal(due.afterHours, true);
  });

  it("営業日の16時以降は翌営業日中", () => {
    const due = replyDue(calendar, jst("2026-12-16 17:00"));
    assert.equal(due.label, "翌営業日の12月17日（木）中");
    assert.equal(due.afterHours, false);
  });

  it("C-2：土曜は翌営業日の月曜中", () => {
    const due = replyDue(calendar, jst("2026-12-19 10:00"));
    assert.equal(due.label, "翌営業日の12月21日（月）中");
    assert.equal(due.afterHours, true);
  });

  it("年末年始の休業中は、休み明けの1月5日中", () => {
    assert.equal(
      replyDue(calendar, jst("2026-12-29 12:00")).label,
      "翌営業日の1月5日（火）中",
    );
  });

  it("金曜の夜で、月曜が成人の日なら火曜中", () => {
    assert.equal(
      replyDue(calendar, jst("2027-01-08 18:00")).label,
      "翌営業日の1月12日（火）中",
    );
  });
});
