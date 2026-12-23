// 会話ログ登録API（POST /api/conversation-logs）の結合テスト
// 期待値の根拠：docs/api.md（1会話1行にまとめる・結果と分類の決め方）
// テストで作る会話ログは、会話IDが「apitest-」で始まる
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertBadRequest,
  ISO_UTC,
  postApi,
  queryLocalD1,
  RUN_ID,
  sqlString,
  testConversationId,
} from "@/tests/api/helpers";

type Log = {
  conversation_id: string;
  category: string;
  result: "resolved" | "handed_off";
  turns: number;
  started_at: string;
  updated_at: string;
};

const record = (conversationId: string, category: unknown, result: unknown) =>
  postApi<Log>("/api/conversation-logs", {
    conversation_id: conversationId,
    category,
    result,
  });

/** 200で、docs/api.mdのレスポンスの形（その会話の今の記録）であること */
function assertLog(
  response: { status: number; body: Log },
  expected: Pick<Log, "conversation_id" | "category" | "result" | "turns">,
): Log {
  assert.equal(
    response.status,
    200,
    `200のはずが${response.status}：${JSON.stringify(response.body)}`,
  );
  const body = response.body;
  assert.deepEqual(Object.keys(body).sort(), [
    "category",
    "conversation_id",
    "result",
    "started_at",
    "turns",
    "updated_at",
  ]);
  assert.deepEqual(
    {
      conversation_id: body.conversation_id,
      category: body.category,
      result: body.result,
      turns: body.turns,
    },
    expected,
  );
  assert.match(body.started_at, ISO_UTC);
  assert.match(body.updated_at, ISO_UTC);
  return body;
}

async function selectLog(conversationId: string): Promise<Log | undefined> {
  const rows = await queryLocalD1<Log>(
    `SELECT conversation_id, category, result, turns, started_at, updated_at
     FROM conversation_logs WHERE conversation_id = ${sqlString(conversationId)}`,
  );
  return rows[0];
}

describe("会話ログ：登録と、同じ会話IDでの更新", () => {
  const id = testConversationId("log-update");
  let first: Log | undefined;

  it("新しい会話IDは1行目として記録される（回数1）", async () => {
    first = assertLog(await record(id, "faq", "resolved"), {
      conversation_id: id,
      category: "faq",
      result: "resolved",
      turns: 1,
    });
    assert.equal(
      first.updated_at,
      first.started_at,
      "1回目は開始と更新が同じ時刻のはずです",
    );
  });

  it("同じ会話IDで送ると、新しい行は作らず回数が増え、分類は最初のまま", async () => {
    assert.ok(first, "前のテストで記録できていません");
    const second = assertLog(await record(id, "product", "resolved"), {
      conversation_id: id,
      category: "faq",
      result: "resolved",
      turns: 2,
    });
    assert.equal(
      second.started_at,
      first.started_at,
      "開始の時刻が変わっています",
    );
    assert.ok(
      second.updated_at >= first.updated_at,
      "更新の時刻が戻っています",
    );

    const [row] = await queryLocalD1<{ count: number }>(
      `SELECT COUNT(*) AS count FROM conversation_logs WHERE conversation_id = ${sqlString(id)}`,
    );
    assert.equal(row.count, 1, "1会話1行になっていません");
  });

  it("引き継いだら、結果はhanded_offになり、分類は引き継いだときの分類になる", async () => {
    assertLog(await record(id, "order_change", "handed_off"), {
      conversation_id: id,
      category: "order_change",
      result: "handed_off",
      turns: 3,
    });
  });

  it("一度引き継いだら、あとでボットが解決してもhanded_offのまま", async () => {
    const last = assertLog(await record(id, "faq", "resolved"), {
      conversation_id: id,
      category: "order_change",
      result: "handed_off",
      turns: 4,
    });
    // APIの返事とD1の中身が同じ
    assert.deepEqual(await selectLog(id), last);
  });
});

describe("会話ログ：最初の分類が「その他」のとき", () => {
  const id = testConversationId("log-other-first");

  it("最初が「その他」なら、次に来た分類にする。その次からは変えない", async () => {
    assertLog(await record(id, "other", "resolved"), {
      conversation_id: id,
      category: "other",
      result: "resolved",
      turns: 1,
    });
    assertLog(await record(id, "stock", "resolved"), {
      conversation_id: id,
      category: "stock",
      result: "resolved",
      turns: 2,
    });
    assertLog(await record(id, "product", "resolved"), {
      conversation_id: id,
      category: "stock",
      result: "resolved",
      turns: 3,
    });
  });
});

describe("会話ログ：日本語の分類名と結果", () => {
  it("「その他」「ボットで解決」を受け付け、コードで記録する", async () => {
    const id = testConversationId("log-ja-resolved");
    assertLog(await record(id, "その他", "ボットで解決"), {
      conversation_id: id,
      category: "other",
      result: "resolved",
      turns: 1,
    });
  });

  it("「注文の変更・キャンセル」「引き継ぎ」を受け付け、D1にもコードで入る", async () => {
    const id = testConversationId("log-ja-handoff");
    const body = assertLog(
      await record(id, "注文の変更・キャンセル", "引き継ぎ"),
      {
        conversation_id: id,
        category: "order_change",
        result: "handed_off",
        turns: 1,
      },
    );
    assert.deepEqual(await selectLog(id), body);
  });
});

describe("会話ログ：入力チェック（400）", () => {
  // 400で記録されないことを最後に確かめるため、会話IDを「〜-invalid-」で始める
  const invalidId = (label: string) => testConversationId(`invalid-${label}`);

  it("空のオブジェクトは400で、必須項目がすべてdetailsに入る", async () => {
    assertBadRequest(await postApi("/api/conversation-logs", {}), [
      "conversation_id",
      "category",
      "result",
    ]);
  });

  it("JSONでない本文は400", async () => {
    assertBadRequest(
      await postApi("/api/conversation-logs", "これはJSONではありません"),
    );
  });

  it("会話IDが空文字・空白だけ・数値だと400", async () => {
    assertBadRequest(await record("", "faq", "resolved"), ["conversation_id"]);
    assertBadRequest(await record("   ", "faq", "resolved"), [
      "conversation_id",
    ]);
    assertBadRequest(
      await postApi("/api/conversation-logs", {
        conversation_id: 12345,
        category: "faq",
        result: "resolved",
      }),
      ["conversation_id"],
    );
  });

  it("ない分類・分類の型が違うと400", async () => {
    assertBadRequest(
      await record(invalidId("category-unknown"), "unknown", "resolved"),
      ["category"],
    );
    assertBadRequest(
      await record(invalidId("category-number"), 1, "resolved"),
      ["category"],
    );
  });

  it("結果がresolved・handed_off（ボットで解決・引き継ぎ）以外だと400", async () => {
    assertBadRequest(await record(invalidId("result-unknown"), "faq", "done"), [
      "result",
    ]);
    assertBadRequest(await record(invalidId("result-empty"), "faq", ""), [
      "result",
    ]);
    assertBadRequest(await record(invalidId("result-boolean"), "faq", true), [
      "result",
    ]);
  });

  it("400にした会話ログは、D1に記録されていない", async () => {
    const [row] = await queryLocalD1<{ count: number }>(
      `SELECT COUNT(*) AS count FROM conversation_logs WHERE conversation_id LIKE ${sqlString(`${RUN_ID}-invalid-%`)}`,
    );
    assert.equal(row.count, 0);
  });
});
