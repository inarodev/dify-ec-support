import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resetDemoData } from "@/lib/demo-reset";

// D1の偽物。resetDemoDataが使うprepareとbatchだけを持ち、送られたSQLを記録する
function fakeD1() {
  const batches: string[][] = [];
  const db = {
    prepare: (sql: string) => ({ sql }),
    batch: async (statements: { sql: string }[]) => {
      batches.push(statements.map((s) => s.sql));
      return [];
    },
  };
  // 使わないメソッドを持たないので、asでD1として扱う
  return { db: db as unknown as D1Database, batches };
}

describe("resetDemoData", () => {
  const now = new Date("2026-12-15T20:00:00Z"); // Cronが動く時刻（日本時間の12月16日5時）

  it("1回のbatchで、問い合わせと会話ログを消してから入れ直す", async () => {
    const { db, batches } = fakeD1();
    const result = await resetDemoData(db, now);
    assert.equal(batches.length, 1);
    const [sqls] = batches;
    assert.deepEqual(sqls.slice(0, 2), [
      "DELETE FROM inquiries;",
      "DELETE FROM conversation_logs;",
    ]);
    const logInserts = sqls.filter((s) =>
      s.startsWith("INSERT INTO conversation_logs"),
    );
    const inquiryInserts = sqls.filter((s) =>
      s.startsWith("INSERT INTO inquiries"),
    );
    assert.equal(logInserts.length, result.logs);
    assert.equal(inquiryInserts.length, result.inquiries);
    assert.equal(sqls.length, 2 + result.logs + result.inquiries);
    assert.ok(result.logs > 0 && result.inquiries > 0);
  });

  it("1文ずつD1の上限（100KB）に収まる", async () => {
    const { db, batches } = fakeD1();
    await resetDemoData(db, now);
    const longest = Math.max(
      ...batches[0].map((s) => new TextEncoder().encode(s).length),
    );
    assert.ok(longest < 100_000, `いちばん長い文が${longest}バイト`);
  });

  it("同じ時刻なら同じ中身になる（毎日の戻し方が決まっている）", async () => {
    const a = fakeD1();
    const b = fakeD1();
    await resetDemoData(a.db, now);
    await resetDemoData(b.db, now);
    assert.deepEqual(a.batches, b.batches);
  });
});
