import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { insertInquiry } from "@/lib/inquiry-store";
import { newInquirySchema } from "@/schemas/inquiry";
import type { InquiryToInsert } from "@/types/inquiry";

// D1の偽物。insertInquiryが使うメソッドだけを持ち、送られたSQLと値を記録する
type Call = { sql: string; values: unknown[] };

function fakeD1(options: {
  /** SELECTのたびに返す「今ある最後の受付番号」（nullは、その日の受付がまだない） */
  lastIds?: (string | null)[];
  /** INSERTのたびに投げるエラー（nullは成功） */
  insertErrors?: (Error | null)[];
}) {
  const lastIds = [...(options.lastIds ?? [])];
  const insertErrors = [...(options.insertErrors ?? [])];
  const calls: Call[] = [];
  const db = {
    prepare(sql: string) {
      return {
        bind(...values: unknown[]) {
          calls.push({ sql, values });
          return {
            async first() {
              const id = lastIds.shift() ?? null;
              return id ? { id } : null;
            },
            async run() {
              const error = insertErrors.shift();
              if (error) throw error;
              return { success: true, meta: {}, results: [] };
            },
          };
        },
      };
    },
  };
  return {
    // 使わないメソッドを持たないので、asでD1として扱う
    db: db as unknown as D1Database,
    selects: () => calls.filter((c) => c.sql.trimStart().startsWith("SELECT")),
    inserts: () => calls.filter((c) => c.sql.trimStart().startsWith("INSERT")),
  };
}

/** INSERT文の列名と「?番号」を対応させ、bindした値から { 列名: 値 } の行を組み立てる */
function rowOf({ sql, values }: Call): Record<string, unknown> {
  const columns =
    sql
      .match(/INSERT INTO inquiries \(([^)]*)\)/)?.[1]
      .split(",")
      .map((c) => c.trim()) ?? [];
  const placeholders =
    sql
      .match(/VALUES \(([^)]*)\)/)?.[1]
      .split(",")
      .map((p) => Number(p.trim().slice(1))) ?? [];
  assert.equal(columns.length, placeholders.length, "列と値の数が合わない");
  // ?1はvalues[0]。同じ番号を2つの列で使ってよい（received_atとupdated_atは?15）
  return Object.fromEntries(
    columns.map((column, i) => [column, values[placeholders[i] - 1]]),
  );
}

const UNIQUE_ERROR = new Error(
  "D1_ERROR: UNIQUE constraint failed: inquiries.id: SQLITE_CONSTRAINT",
);

// 12月16日（水）10時（日本時間）に受け付けた、必須の項目だけの問い合わせ
const MINIMAL: InquiryToInsert = {
  ...newInquirySchema.parse({
    category: "order_change",
    summary: "注文のキャンセル",
    customer_name: "山田太郎",
    contact_method: "email",
    contact_value: "taro@example.com",
  }),
  priority: "normal",
  received_at: "2026-12-16T01:00:00.000Z",
  due_at: "2026-12-16T09:00:00.000Z",
};

describe("insertInquiry：受付番号の採番", () => {
  it("その日の最初の受付は001。日本時間の日付でその日の番号を探す", async () => {
    const d1 = fakeD1({ lastIds: [null] });
    assert.equal(await insertInquiry(d1.db, MINIMAL), "Q-261216-001");
    assert.equal(d1.selects().length, 1);
    assert.deepEqual(d1.selects()[0].values, ["Q-261216-%"]);
    // 文字列の大きい順で最後の1件を取る（3桁の0埋めなので、文字列の順＝番号の順）
    assert.match(
      d1.selects()[0].sql,
      /WHERE id LIKE \?1 ORDER BY id DESC LIMIT 1/,
    );
  });

  it("その日の受付があれば、最後の番号の次にする", async () => {
    const d1 = fakeD1({ lastIds: ["Q-261216-007"] });
    assert.equal(await insertInquiry(d1.db, MINIMAL), "Q-261216-008");
  });

  it("繰り上がり：009の次は010、099の次は100", async () => {
    assert.equal(
      await insertInquiry(fakeD1({ lastIds: ["Q-261216-009"] }).db, MINIMAL),
      "Q-261216-010",
    );
    assert.equal(
      await insertInquiry(fakeD1({ lastIds: ["Q-261216-099"] }).db, MINIMAL),
      "Q-261216-100",
    );
  });

  it("日付は日本時間で決める：UTCの15時（日本の0時）から翌日の番号になる", async () => {
    const before = fakeD1({});
    await insertInquiry(before.db, {
      ...MINIMAL,
      received_at: "2026-12-15T14:59:59.000Z",
    }); // 15日23:59（日本時間）
    assert.deepEqual(before.selects()[0].values, ["Q-261215-%"]);

    const after = fakeD1({});
    await insertInquiry(after.db, {
      ...MINIMAL,
      received_at: "2026-12-15T15:00:00.000Z",
    }); // 16日0:00（日本時間）
    assert.deepEqual(after.selects()[0].values, ["Q-261216-%"]);
  });

  it("年をまたぐ：大みそかのUTC 15時は、翌年の元日の番号", async () => {
    const d1 = fakeD1({});
    assert.equal(
      await insertInquiry(d1.db, {
        ...MINIMAL,
        received_at: "2026-12-31T15:00:00.000Z",
      }),
      "Q-270101-001",
    );
  });
});

describe("insertInquiry：保存する値", () => {
  it("すべての項目を、対応する列に入れる。updated_atは受付日時と同じ", async () => {
    const d1 = fakeD1({ lastIds: ["Q-261216-002"] });
    const full: InquiryToInsert = {
      ...MINIMAL,
      conversation_id: "conv-1",
      category: "stock",
      priority: "normal",
      order_number: "A-1001",
      contact_method: "phone",
      contact_value: "03-XXXX-XXXX",
      preferred_time: "平日の夕方",
      product_id: "PF-001",
      color: "ネイビー",
      size: "M",
      system_stock: 0, // 0は「在庫なし」という値。nullにしてはいけない
    };
    await insertInquiry(d1.db, full);

    assert.equal(d1.inserts().length, 1);
    assert.deepEqual(rowOf(d1.inserts()[0]), {
      id: "Q-261216-003",
      conversation_id: "conv-1",
      category: "stock",
      priority: "normal",
      summary: "注文のキャンセル",
      order_number: "A-1001",
      customer_name: "山田太郎",
      contact_method: "phone",
      contact_value: "03-XXXX-XXXX",
      preferred_time: "平日の夕方",
      product_id: "PF-001",
      color: "ネイビー",
      size: "M",
      system_stock: 0,
      received_at: "2026-12-16T01:00:00.000Z",
      due_at: "2026-12-16T09:00:00.000Z",
      updated_at: "2026-12-16T01:00:00.000Z",
    });
  });

  it("省略した項目は、undefinedではなくnullで渡す（D1はundefinedを受け付けないため）", async () => {
    const d1 = fakeD1({});
    await insertInquiry(d1.db, MINIMAL);
    const { values } = d1.inserts()[0];
    assert.equal(values.length, 16);
    assert.ok(!values.includes(undefined), "undefinedが混ざっている");
    const row = rowOf(d1.inserts()[0]);
    for (const column of [
      "conversation_id",
      "order_number",
      "preferred_time",
      "product_id",
      "color",
      "size",
      "system_stock",
    ]) {
      assert.equal(row[column], null, column);
    }
  });
});

describe("insertInquiry：番号がぶつかったときのやり直し", () => {
  it("UNIQUEのエラーなら、番号を取り直してもう一度保存する", async () => {
    // 1回目：001で保存しようとしたら、同時に受け付けた別の問い合わせが001を使っていた
    // 2回目：取り直すと最後は001なので、002で保存できる
    const d1 = fakeD1({
      lastIds: [null, "Q-261216-001"],
      insertErrors: [UNIQUE_ERROR, null],
    });
    assert.equal(await insertInquiry(d1.db, MINIMAL), "Q-261216-002");
    assert.equal(d1.selects().length, 2);
    assert.deepEqual(
      d1.inserts().map((c) => c.values[0]),
      ["Q-261216-001", "Q-261216-002"],
    );
  });

  it("3回続けてぶつかったら、あきらめてエラーを投げる", async () => {
    const d1 = fakeD1({
      lastIds: [null, "Q-261216-001", "Q-261216-002"],
      insertErrors: [UNIQUE_ERROR, UNIQUE_ERROR, UNIQUE_ERROR, null],
    });
    await assert.rejects(insertInquiry(d1.db, MINIMAL), UNIQUE_ERROR);
    assert.equal(d1.inserts().length, 3); // 4回目は試さない
  });

  it("UNIQUE以外のエラーは、やり直さずにそのまま投げる", async () => {
    const other = new Error("D1_ERROR: no such table: inquiries");
    const d1 = fakeD1({ insertErrors: [other, null] });
    await assert.rejects(insertInquiry(d1.db, MINIMAL), other);
    assert.equal(d1.inserts().length, 1);
  });
});
