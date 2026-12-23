// 3つのAPIに共通の認証（Authorization: Bearer <API_SECRET>）の結合テスト
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertUnauthorized,
  getApi,
  postApi,
  queryLocalD1,
  sqlString,
  testConversationId,
  type Auth,
} from "@/tests/api/helpers";

// 認証さえ通れば受け付けられる、正しい入力にしておく（401の理由が認証だけになるように）
const unauthInquiryId = testConversationId("auth-inquiry");
const unauthLogId = testConversationId("auth-log");

const endpoints = [
  {
    name: "GET /api/stock",
    call: (auth: Auth) => getApi("/api/stock", { product: "PF-001" }, auth),
  },
  {
    name: "POST /api/inquiries",
    call: (auth: Auth) =>
      postApi(
        "/api/inquiries",
        {
          conversation_id: unauthInquiryId,
          category: "order_change",
          summary: "【APIテスト】認証のテスト（登録されないはず）",
          customer_name: "APIテスト",
          contact_method: "email",
          contact_value: "apitest@example.com",
        },
        auth,
      ),
  },
  {
    name: "POST /api/conversation-logs",
    call: (auth: Auth) =>
      postApi(
        "/api/conversation-logs",
        { conversation_id: unauthLogId, category: "faq", result: "resolved" },
        auth,
      ),
  },
];

for (const endpoint of endpoints) {
  describe(`認証：${endpoint.name}`, () => {
    it("Authorizationヘッダーがないと401", async () => {
      assertUnauthorized(await endpoint.call("none"));
    });

    it("シークレットが違うと401", async () => {
      assertUnauthorized(await endpoint.call("wrong"));
    });

    it("Bearerでない形式（Basic）だと、シークレットが正しくても401", async () => {
      assertUnauthorized(await endpoint.call("basic"));
    });

    it("正しいシークレットなら401にならない", async () => {
      const result = await endpoint.call("valid");
      assert.notEqual(result.status, 401);
      assert.ok(
        result.status < 300,
        `成功するはずが${result.status}：${JSON.stringify(result.body)}`,
      );
    });
  });
}

describe("認証：401のときはD1に書き込まない", () => {
  it("401にした問い合わせ・会話ログは保存されていない", async () => {
    // 上の「正しいシークレット」のテストで1件ずつ入るので、401の3回分を含めても1件ずつのはず
    const [inquiries] = await queryLocalD1<{ count: number }>(
      `SELECT COUNT(*) AS count FROM inquiries WHERE conversation_id = ${sqlString(unauthInquiryId)}`,
    );
    const [logs] = await queryLocalD1<{ turns: number }>(
      `SELECT turns FROM conversation_logs WHERE conversation_id = ${sqlString(unauthLogId)}`,
    );
    assert.equal(inquiries.count, 1, "401の問い合わせが保存されています");
    assert.equal(
      logs?.turns,
      1,
      "401の会話ログが記録されています（回数が増えています）",
    );
  });
});
