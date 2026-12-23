// 問い合わせ登録API（POST /api/inquiries）の結合テスト
// 期待値の根拠：docs/api.md（項目・分類のコード・受付番号・返答期限）、db/migrations/0001_init.sql（保存先）
// テストで作る問い合わせは、会話IDが「apitest-」で始まり、名前が「APIテスト」、要約が「【APIテスト】」で始まる
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertBadRequest,
  expectedDue,
  ISO_UTC,
  jstParts,
  postApi,
  queryLocalD1,
  RUN_ID,
  sqlString,
  testConversationId,
} from "@/tests/api/helpers";

type Created = {
  inquiry_id: string;
  category: string;
  category_label: string;
  priority: "high" | "normal";
  received_at: string;
  due_at: string;
  due_label: string;
  after_hours: boolean;
  reply_message: string;
};

type InquiryRow = {
  id: string;
  conversation_id: string | null;
  category: string;
  priority: string;
  summary: string;
  order_number: string | null;
  customer_name: string;
  contact_method: string;
  contact_value: string;
  preferred_time: string | null;
  product_id: string | null;
  color: string | null;
  size: string | null;
  system_stock: number | null;
  received_at: string;
  due_at: string;
  status: string;
};

// 人に引き継ぐ分類（docs/api.mdの「分類のコード」で問い合わせ登録が○のもの）
const HANDOFF_CATEGORIES = [
  { code: "order_change", label: "注文の変更・キャンセル" },
  { code: "delivery_trouble", label: "配送トラブル" },
  { code: "wrong_or_defective", label: "誤配送・不良" },
  { code: "return_exchange", label: "返品・交換" },
  { code: "stock", label: "在庫確認" },
  { code: "restock", label: "入荷・予約" },
  { code: "account", label: "アカウント・システム" },
  { code: "complaint", label: "要望・クレーム" },
];
// 人に引き継がない分類（コードと日本語の名前）
const NON_HANDOFF_CATEGORIES = [
  "faq",
  "product",
  "shipping_date",
  "other",
  "FAQ",
  "商品相談",
  "発送日の確認",
  "その他",
];

const ID_PATTERN = /^Q-(\d{6})-(\d{3})$/;

/** 必須項目だけの正しい本文。labelは会話IDと要約に入れて、どのテストのデータかわかるようにする */
function validBody(label: string, overrides: Record<string, unknown> = {}) {
  return {
    conversation_id: testConversationId(label),
    category: "order_change",
    summary: `【APIテスト】${label}`,
    customer_name: "APIテスト",
    contact_method: "email",
    contact_value: "apitest@example.com",
    ...overrides,
  };
}

const register = (body: unknown) => postApi<Created>("/api/inquiries", body);

/**
 * 201で、受付番号・分類・優先度・返答期限が仕様どおりであることを確かめる。
 * 返答期限は、返ってきた受付日時（received_at）から仕様のルールで計算した値と比べる
 */
function assertCreated(
  result: { status: number; body: Created },
  expected: { category: string; label: string; priority: "high" | "normal" },
): Created {
  assert.equal(
    result.status,
    201,
    `201のはずが${result.status}：${JSON.stringify(result.body)}`,
  );
  const body = result.body;
  assert.deepEqual(Object.keys(body).sort(), [
    "after_hours",
    "category",
    "category_label",
    "due_at",
    "due_label",
    "inquiry_id",
    "priority",
    "received_at",
    "reply_message",
  ]);

  assert.equal(body.category, expected.category);
  assert.equal(body.category_label, expected.label);
  assert.equal(body.priority, expected.priority);

  // 受付日時はUTCのISO 8601で、今の時刻に近い
  assert.match(body.received_at, ISO_UTC);
  assert.ok(
    Math.abs(Date.parse(body.received_at) - Date.now()) < 5 * 60 * 1000,
    "受付日時が今の時刻とずれています",
  );

  // 受付番号：Q-受付日（日本時間のYYMMDD）-連番3桁
  const match = body.inquiry_id.match(ID_PATTERN);
  assert.ok(match, `受付番号の形が違います：${body.inquiry_id}`);
  const yymmdd = jstParts(body.received_at)
    .dateKey.slice(2)
    .replaceAll("-", "");
  assert.equal(
    match[1],
    yymmdd,
    "受付番号の日付が、日本時間の受付日と違います",
  );
  assert.ok(Number(match[2]) >= 1);

  // 返答期限：営業日の16時より前は当日中、それ以降と休業日は翌営業日中（その日の18時）
  const due = expectedDue(body.received_at);
  assert.match(body.due_at, ISO_UTC);
  assert.equal(body.due_at, due.dueAt);
  assert.equal(body.after_hours, due.afterHours);
  assert.ok(
    body.due_label.includes(`${due.dateLabel}中`),
    `due_labelに返答日（${due.dateLabel}中）がありません：${body.due_label}`,
  );
  if (due.sameDay) {
    assert.ok(
      !body.due_label.startsWith("翌営業日"),
      `当日中のはずが翌営業日になっています：${body.due_label}`,
    );
  } else {
    assert.ok(
      body.due_label.startsWith("翌営業日の"),
      `翌営業日のはずです：${body.due_label}`,
    );
  }

  assert.ok(
    body.reply_message.startsWith(
      `受付番号${body.inquiry_id}で承りました。${body.due_label}に、`,
    ),
    `reply_messageに受付番号と返答期限がありません：${body.reply_message}`,
  );
  return body;
}

async function selectInquiry(id: string): Promise<InquiryRow | undefined> {
  const rows = await queryLocalD1<InquiryRow>(
    `SELECT id, conversation_id, category, priority, summary, order_number, customer_name, contact_method,
       contact_value, preferred_time, product_id, color, size, system_stock, received_at, due_at, status
     FROM inquiries WHERE id = ${sqlString(id)}`,
  );
  return rows[0];
}

describe("問い合わせ：登録できる（201）", () => {
  it("分類コードとメールで登録すると、受付番号と返答期限が返り、D1に保存される", async () => {
    const request = validBody("code-email", { order_number: "APITEST-0001" });
    const body = assertCreated(await register(request), {
      category: "order_change",
      label: "注文の変更・キャンセル",
      priority: "normal",
    });
    // docs/api.mdの例と同じ言い方
    assert.equal(
      body.reply_message,
      `受付番号${body.inquiry_id}で承りました。${body.due_label}に、担当者よりメールでご連絡します。`,
    );

    assert.deepEqual(await selectInquiry(body.inquiry_id), {
      id: body.inquiry_id,
      conversation_id: request.conversation_id,
      category: "order_change",
      priority: "normal",
      summary: request.summary,
      order_number: "APITEST-0001",
      customer_name: "APIテスト",
      contact_method: "email",
      contact_value: "apitest@example.com",
      preferred_time: null,
      product_id: null,
      color: null,
      size: null,
      system_stock: null,
      received_at: body.received_at,
      due_at: body.due_at,
      status: "open", // 新しい問い合わせは未対応から始まる
    });
  });

  it("連絡方法の「電話」を受け付け、D1にはphoneで保存される", async () => {
    const request = validBody("phone-ja", {
      category: "delivery_trouble",
      contact_method: "電話",
      contact_value: "090-0000-0000",
      preferred_time: "平日の午後",
    });
    const body = assertCreated(await register(request), {
      category: "delivery_trouble",
      label: "配送トラブル",
      priority: "normal",
    });
    assert.ok(
      body.reply_message.includes("電話"),
      `電話で連絡する旨がありません：${body.reply_message}`,
    );

    const row = await selectInquiry(body.inquiry_id);
    assert.equal(row?.contact_method, "phone");
    assert.equal(row?.contact_value, "090-0000-0000");
    assert.equal(row?.preferred_time, "平日の午後");
  });

  it("連絡方法の「メール」を受け付け、D1にはemailで保存される", async () => {
    const body = assertCreated(
      await register(validBody("email-ja", { contact_method: "メール" })),
      {
        category: "order_change",
        label: "注文の変更・キャンセル",
        priority: "normal",
      },
    );
    assert.ok(body.reply_message.includes("メールで"));
    assert.equal(
      (await selectInquiry(body.inquiry_id))?.contact_method,
      "email",
    );
  });

  it('在庫確認：商品・色・サイズと、文字列で来たsystem_stock（"3"）を数値で保存する', async () => {
    const request = validBody("stock", {
      category: "stock",
      product_id: "PF-001",
      color: "ホワイト",
      size: "XL",
      system_stock: "3",
    });
    const body = assertCreated(await register(request), {
      category: "stock",
      label: "在庫確認",
      priority: "normal",
    });

    const row = await selectInquiry(body.inquiry_id);
    assert.equal(row?.product_id, "PF-001");
    assert.equal(row?.color, "ホワイト");
    assert.equal(row?.size, "XL");
    assert.equal(row?.system_stock, 3);
  });

  it("system_stockは数値の0も受け付ける", async () => {
    const body = assertCreated(
      await register(
        validBody("stock-zero", { category: "restock", system_stock: 0 }),
      ),
      {
        category: "restock",
        label: "入荷・予約",
        priority: "normal",
      },
    );
    assert.equal((await selectInquiry(body.inquiry_id))?.system_stock, 0);
  });

  it("省略できる項目は空文字でもよく、D1にはNULLで入る（会話IDも空文字）", async () => {
    const request = validBody("empty-optional", {
      conversation_id: "",
      order_number: "",
      preferred_time: "",
      product_id: "",
      color: "",
      size: "",
      system_stock: "",
    });
    const body = assertCreated(await register(request), {
      category: "order_change",
      label: "注文の変更・キャンセル",
      priority: "normal",
    });

    const row = await selectInquiry(body.inquiry_id);
    assert.ok(row, "D1に保存されていません");
    assert.deepEqual(
      {
        conversation_id: row.conversation_id,
        order_number: row.order_number,
        preferred_time: row.preferred_time,
        product_id: row.product_id,
        color: row.color,
        size: row.size,
        system_stock: row.system_stock,
      },
      {
        conversation_id: null,
        order_number: null,
        preferred_time: null,
        product_id: null,
        color: null,
        size: null,
        system_stock: null,
      },
    );
  });

  it("要約は1000文字ちょうどなら受け付ける", async () => {
    const head = "【APIテスト】1000文字";
    const summary = head + "あ".repeat(1000 - head.length);
    assert.equal(summary.length, 1000);
    const body = assertCreated(
      await register(validBody("summary-1000", { summary })),
      {
        category: "order_change",
        label: "注文の変更・キャンセル",
        priority: "normal",
      },
    );
    assert.equal((await selectInquiry(body.inquiry_id))?.summary, summary);
  });
});

describe("問い合わせ：日本語の分類名と優先度", () => {
  const ids: string[] = [];

  it("人に引き継ぐ8つの分類を、日本語の名前で受け付ける（誤配送・不良だけhigh）", async () => {
    for (const { code, label } of HANDOFF_CATEGORIES) {
      const body = assertCreated(
        await register(validBody(`ja-${code}`, { category: label })),
        {
          category: code,
          label,
          priority: code === "wrong_or_defective" ? "high" : "normal",
        },
      );
      ids.push(body.inquiry_id);
    }
  });

  it("D1には分類のコードと優先度で保存される", async () => {
    assert.equal(
      ids.length,
      HANDOFF_CATEGORIES.length,
      "前のテストで登録できていません",
    );
    const rows = await queryLocalD1<{
      id: string;
      category: string;
      priority: string;
    }>(
      `SELECT id, category, priority FROM inquiries WHERE id IN (${ids.map(sqlString).join(", ")})`,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    HANDOFF_CATEGORIES.forEach(({ code }, i) => {
      assert.deepEqual(byId.get(ids[i]), {
        id: ids[i],
        category: code,
        priority: code === "wrong_or_defective" ? "high" : "normal",
      });
    });
  });

  it("続けて登録すると、受付番号の連番が増えていく", () => {
    assert.equal(
      ids.length,
      HANDOFF_CATEGORIES.length,
      "前のテストで登録できていません",
    );
    // ほかのテストも並行で登録するので、+1ちょうどではなく「増えている」ことを確かめる
    for (let i = 1; i < ids.length; i++) {
      const [, prevDate, prevNo] = ID_PATTERN.exec(ids[i - 1]) ?? [];
      const [, date, no] = ID_PATTERN.exec(ids[i]) ?? [];
      if (date !== prevDate) continue; // 日本時間の0時をまたいだときは、連番が1から始まり直す
      assert.ok(
        Number(no) > Number(prevNo),
        `${ids[i - 1]}のあとが${ids[i]}になっています`,
      );
    }
  });
});

describe("問い合わせ：入力チェック（400）", () => {
  // 400で保存されないことを最後に確かめるため、会話IDを「〜-invalid-」で始める
  const invalid = (label: string, overrides: Record<string, unknown>) =>
    validBody(`invalid-${label}`, overrides);

  it("空のオブジェクトは400で、必須項目がすべてdetailsに入る", async () => {
    assertBadRequest(await register({}), [
      "category",
      "summary",
      "customer_name",
      "contact_method",
      "contact_value",
    ]);
  });

  it("JSONでない本文は400", async () => {
    assertBadRequest(await register("これはJSONではありません"));
  });

  it("人に引き継がない分類（コード・日本語の名前）は400", async () => {
    for (const category of NON_HANDOFF_CATEGORIES) {
      assertBadRequest(
        await register(invalid(`category-${category}`, { category })),
        ["category"],
      );
    }
  });

  it("ない分類・分類の型が違う（数値）と400", async () => {
    assertBadRequest(
      await register(invalid("category-unknown", { category: "unknown" })),
      ["category"],
    );
    assertBadRequest(
      await register(invalid("category-number", { category: 1 })),
      ["category"],
    );
  });

  it("要約が空・1001文字・数値だと400", async () => {
    assertBadRequest(
      await register(invalid("summary-empty", { summary: "" })),
      ["summary"],
    );
    assertBadRequest(
      await register(invalid("summary-1001", { summary: "あ".repeat(1001) })),
      ["summary"],
    );
    assertBadRequest(
      await register(invalid("summary-number", { summary: 123 })),
      ["summary"],
    );
  });

  it("名前がない・空白だけだと400", async () => {
    assertBadRequest(
      await register(invalid("name-missing", { customer_name: undefined })),
      ["customer_name"],
    );
    assertBadRequest(
      await register(invalid("name-blank", { customer_name: "   " })),
      ["customer_name"],
    );
  });

  it("連絡方法がemail・phone（メール・電話）以外だと400", async () => {
    assertBadRequest(
      await register(invalid("method-fax", { contact_method: "fax" })),
      ["contact_method"],
    );
    assertBadRequest(
      await register(invalid("method-line", { contact_method: "LINE" })),
      ["contact_method"],
    );
  });

  it("連絡先がメールアドレス・電話番号の形でないと400", async () => {
    assertBadRequest(
      await register(
        invalid("email-format", {
          contact_method: "email",
          contact_value: "not-an-email",
        }),
      ),
      ["contact_value"],
    );
    assertBadRequest(
      await register(
        invalid("phone-short", {
          contact_method: "phone",
          contact_value: "123",
        }),
      ),
      ["contact_value"],
    );
    assertBadRequest(
      await register(
        invalid("phone-email", {
          contact_method: "電話",
          contact_value: "apitest@example.com",
        }),
      ),
      ["contact_value"],
    );
  });

  it("system_stockが数字でない・マイナス・小数だと400", async () => {
    assertBadRequest(
      await register(invalid("stock-text", { system_stock: "abc" })),
      ["system_stock"],
    );
    assertBadRequest(
      await register(invalid("stock-minus", { system_stock: -1 })),
      ["system_stock"],
    );
    assertBadRequest(
      await register(invalid("stock-decimal", { system_stock: 1.5 })),
      ["system_stock"],
    );
  });

  it("400にした問い合わせは、D1に保存されていない", async () => {
    const [row] = await queryLocalD1<{ count: number }>(
      `SELECT COUNT(*) AS count FROM inquiries WHERE conversation_id LIKE ${sqlString(`${RUN_ID}-invalid-%`)}`,
    );
    assert.equal(row.count, 0);
  });
});
