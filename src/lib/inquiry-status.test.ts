import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  compareForList,
  remainingLabel,
  urgencyOf,
} from "@/lib/inquiry-status";

const now = new Date("2026-12-15T03:00:00Z"); // 日本時間12時
const hours = (h: number) =>
  new Date(now.getTime() + h * 60 * 60 * 1000).toISOString();

describe("期限で目立たせる条件", () => {
  it("期限切れ・期限が近い（24時間以内）・まだ先", () => {
    assert.equal(
      urgencyOf({ status: "open", due_at: hours(-1) }, now).level,
      "overdue",
    );
    assert.equal(
      urgencyOf({ status: "open", due_at: hours(6) }, now).level,
      "soon",
    );
    assert.equal(
      urgencyOf({ status: "in_progress", due_at: hours(24) }, now).level,
      "soon",
    );
    assert.equal(
      urgencyOf({ status: "open", due_at: hours(30) }, now).level,
      null,
    );
  });

  it("対応済みは目立たせない", () => {
    assert.deepEqual(
      {
        ...urgencyOf({ status: "done", due_at: hours(-5) }, now),
        remainingMs: 0,
      },
      { level: null, heldTooLong: false, remainingMs: 0 },
    );
  });

  it("保留のまま期限が近い・切れたものは、別の印を付ける", () => {
    assert.equal(
      urgencyOf({ status: "on_hold", due_at: hours(3) }, now).heldTooLong,
      true,
    );
    assert.equal(
      urgencyOf({ status: "on_hold", due_at: hours(-3) }, now).heldTooLong,
      true,
    );
    assert.equal(
      urgencyOf({ status: "on_hold", due_at: hours(48) }, now).heldTooLong,
      false,
    );
    assert.equal(
      urgencyOf({ status: "in_progress", due_at: hours(3) }, now).heldTooLong,
      false,
    );
  });

  it("残りの言い方", () => {
    assert.equal(
      remainingLabel(3 * 60 * 60 * 1000 + 59 * 60 * 1000),
      "あと3時間",
    );
    assert.equal(remainingLabel(45 * 60 * 1000), "あと45分");
    assert.equal(remainingLabel(-2 * 60 * 60 * 1000), "2時間超過");
    assert.equal(remainingLabel(47 * 60 * 60 * 1000), "あと47時間");
    assert.equal(remainingLabel(-50 * 60 * 60 * 1000), "2日超過");
  });
});

describe("一覧の並び", () => {
  it("対応済みでないものを期限順に、対応済みは受付が新しい順にあとへ", () => {
    const rows = [
      {
        id: "done-old",
        status: "done" as const,
        due_at: hours(-50),
        received_at: hours(-60),
      },
      {
        id: "late",
        status: "open" as const,
        due_at: hours(5),
        received_at: hours(-1),
      },
      {
        id: "done-new",
        status: "done" as const,
        due_at: hours(-10),
        received_at: hours(-20),
      },
      {
        id: "early",
        status: "on_hold" as const,
        due_at: hours(-2),
        received_at: hours(-30),
      },
    ];
    assert.deepEqual(
      [...rows].sort(compareForList).map((r) => r.id),
      ["early", "late", "done-new", "done-old"],
    );
  });
});
