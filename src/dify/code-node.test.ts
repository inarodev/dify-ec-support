import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canHandOff, CATEGORY_CODES, categoryLabel } from "@/lib/categories";
import { knowledgeText, loadCodeNode } from "@/dify/code-node";

const clock = loadCodeNode("clock.js");
const route = loadCodeNode("route.js");
const collect = loadCodeNode("collect.js");
const stockResult = loadCodeNode("stock_result.js");
const registerResult = loadCodeNode("register_result.js");

const PRODUCTS = { id: "products-id", fileName: "products.md" };
const RULES = { id: "rules-id", fileName: "rules.md" };

/** 日本時間の日時（例："2026-12-16 11:00"）をISO 8601にする */
const jst = (value: string) => `${value.replace(" ", "T")}:00+09:00`;

describe("日時と営業日（docs/test-questions.mdの発送日の確認）", () => {
  it("S-1：平日の11時は本日発送、翌日に届く", () => {
    const out = clock({ now: jst("2026-12-16 11:00") });
    assert.equal(out.after_hours, "no");
    assert.equal(out.ship_date_label, "12月16日（水）");
    assert.match(
      String(out.context),
      /現在の日時：2026年12月16日（水）11:00（日本時間）/,
    );
    assert.match(String(out.context), /発送日：12月16日（水）（本日発送）/);
    assert.match(
      String(out.context),
      /お届けの目安：12月17日（木）。北海道・九州・沖縄・離島は12月18日（金）〜12月19日（土）/,
    );
  });

  it("S-2：金曜の15時は月曜に発送、火曜に届く", () => {
    const out = clock({ now: jst("2026-12-18 15:00") });
    assert.equal(out.ship_date_label, "12月21日（月）");
    assert.match(String(out.context), /お届けの目安：12月22日（火）/);
  });

  it("S-3：年末の14時は、休み明けの1月5日に発送", () => {
    const out = clock({ now: jst("2026-12-28 14:00") });
    assert.equal(out.ship_date_label, "1月5日（火）");
    assert.match(String(out.context), /お届けの目安：1月6日（水）/);
  });

  it("S-4：金曜の18時で月曜が成人の日なら、火曜に発送", () => {
    const out = clock({ now: jst("2027-01-08 18:00") });
    assert.equal(out.after_hours, "yes");
    assert.equal(out.ship_date_label, "1月12日（火）");
    assert.equal(out.next_open_label, "1月12日（火）");
  });

  it("S-6：配達日を指定できるのは注文日の3日後から14日後まで", () => {
    const out = clock({ now: jst("2026-12-16 09:00") });
    assert.match(
      String(out.context),
      /配達日を指定できる範囲：12月19日（土）〜12月30日（水）/,
    );
  });

  it("営業日の開店前は時間外で、窓口は今日の10時から", () => {
    const out = clock({ now: jst("2026-12-16 08:00") });
    assert.equal(out.after_hours, "yes");
    assert.equal(out.next_open_label, "12月16日（水）");
    assert.match(
      String(out.context),
      /営業時間外。スタッフの対応は12月16日（水）の10時以降/,
    );
  });

  it("C-2：土曜は時間外で、窓口は月曜から", () => {
    const out = clock({ now: jst("2026-12-19 10:00") });
    assert.equal(out.after_hours, "yes");
    assert.equal(out.next_open_label, "12月21日（月）");
  });
});

describe("分類を整理", () => {
  it("クラス名を、分類のコードと動きのグループにする", () => {
    assert.deepEqual(route({ class_name: "FAQ", last_category: "" }), {
      category: "faq",
      category_label: "FAQ",
      group: "answer_rules",
      handoff_category: "",
      next_stage: "",
    });
    assert.deepEqual(route({ class_name: "誤配送・不良", last_category: "" }), {
      category: "wrong_or_defective",
      category_label: "誤配送・不良",
      group: "collect",
      handoff_category: "wrong_or_defective",
      next_stage: "collecting",
    });
    assert.equal(
      route({ class_name: "在庫確認", last_category: "" }).group,
      "stock",
    );
    assert.equal(
      route({ class_name: "要望・クレーム", last_category: "" }).group,
      "offer",
    );
    assert.equal(
      route({ class_name: "要望・クレーム", last_category: "" }).next_stage,
      "offered",
    );
  });

  it("「スタッフ対応の希望」は、直前の分類で聞き取りを始める", () => {
    assert.deepEqual(
      route({ class_name: "スタッフ対応の希望", last_category: "account" }),
      {
        category: "account",
        category_label: "アカウント・システム",
        group: "collect",
        handoff_category: "account",
        next_stage: "collecting",
      },
    );
  });

  it("直前の用件がわからないスタッフ対応の希望と、知らないクラス名は「その他」", () => {
    assert.equal(
      route({ class_name: "スタッフ対応の希望", last_category: "faq" }).group,
      "other",
    );
    assert.equal(
      route({ class_name: "知らないクラス", last_category: "" }).category,
      "other",
    );
  });
});

// コードノードはsrc/を読み込めず、分類の名前と「引き継げる分類」を別に書いているので、ずれていないか確かめる
describe("分類の名前と引き継ぎが、アプリ（src/lib/categories.ts）と同じ", () => {
  it("分類を整理：どの分類も、名前・コード・引き継ぐかがアプリと同じになる", () => {
    for (const code of CATEGORY_CODES) {
      const out = route({ class_name: categoryLabel(code), last_category: "" });
      assert.equal(out.category, code, code);
      assert.equal(out.category_label, categoryLabel(code), code);
      // 引き継げる分類だけ、handoff_categoryにコードが入る
      assert.equal(out.handoff_category, canHandOff(code) ? code : "", code);
    }
  });

  it("分類を整理：「スタッフ対応の希望」で聞き取りを始めるのは、アプリで引き継げる分類のときだけ", () => {
    for (const code of CATEGORY_CODES) {
      const out = route({
        class_name: "スタッフ対応の希望",
        last_category: code,
      });
      assert.equal(out.group, canHandOff(code) ? "collect" : "other", code);
      if (canHandOff(code))
        assert.equal(out.category_label, categoryLabel(code), code);
    }
  });

  it("聞き取った内容をまとめる：引き継げる分類の名前がアプリと同じ（ほかの分類は聞き取らないので名前を持たない）", () => {
    for (const code of CATEGORY_CODES) {
      const out = collect({ category: code });
      assert.equal(
        out.category_label,
        canHandOff(code) ? categoryLabel(code) : "",
        code,
      );
    }
  });
});

describe("聞き取った内容をまとめる", () => {
  const empty = {
    customer_name: "",
    order_number: "",
    details: "",
    contact_method: "",
    contact_value: "",
    preferred_time: "",
    product_id: "",
    color: "",
    size: "",
  };

  it("E-1の1通目：内容だけわかり、ほかは足りない", () => {
    const out = collect({
      ...empty,
      category: "wrong_or_defective",
      new_details: "Mを頼んだのにLが届いた",
    });
    assert.equal(out.status, "incomplete");
    assert.equal(
      out.missing_text,
      "お名前、注文番号、ご連絡方法（メールか電話）とご連絡先",
    );
  });

  it("E-1の2通目：名前と注文番号がそろい、連絡方法が足りない", () => {
    const out = collect({
      ...empty,
      category: "wrong_or_defective",
      details: "Mを頼んだのにLが届いた",
      new_customer_name: "山田花子",
      new_order_number: "a-0001",
    });
    assert.equal(out.order_number, "A-0001");
    assert.equal(out.missing_text, "ご連絡方法（メールか電話）とご連絡先");
  });

  it("電話を選んだら、番号とつながりやすい時間帯が必要", () => {
    const out = collect({
      ...empty,
      category: "wrong_or_defective",
      customer_name: "山田花子",
      order_number: "A-0001",
      details: "Mを頼んだのにLが届いた",
      new_contact_method: "電話",
    });
    assert.equal(out.missing_text, "電話番号、お電話がつながりやすい時間帯");
  });

  it("E-1の最後：全部そろうと登録できる", () => {
    const out = collect({
      ...empty,
      category: "wrong_or_defective",
      customer_name: "山田花子",
      order_number: "A-0001",
      details: "Mを頼んだのにLが届いた",
      contact_method: "phone",
      new_contact_value: "０９０－００００－００００",
      new_preferred_time: "平日の夕方",
    });
    assert.equal(out.status, "complete");
    assert.equal(out.contact_value, "090-0000-0000");
    assert.equal(out.contact_label, "お電話");
    assert.equal(out.summary, "Mを頼んだのにLが届いた");
    assert.equal(out.category_label, "誤配送・不良");
  });

  it("メールアドレスを書けば、連絡方法はメールになる。時間帯はいらない", () => {
    const out = collect({
      ...empty,
      category: "account",
      new_customer_name: "山田花子",
      new_details: "ログインできない",
      new_contact_value: "hanako@example.com",
    });
    assert.equal(out.status, "complete");
    assert.equal(out.contact_method, "email");
  });

  it("形の正しくないメールアドレスは聞き直す", () => {
    const out = collect({
      ...empty,
      category: "account",
      customer_name: "山田花子",
      details: "ログインできない",
      new_contact_method: "メール",
      new_contact_value: "hanako@example",
    });
    assert.equal(out.status, "incomplete");
    assert.equal(out.problem_text, "メールアドレスの形が正しくないようです");
    assert.equal(out.missing_text, "メールアドレス");
  });

  it("在庫確認は注文番号がいらず、商品を要約に入れる", () => {
    const out = collect({
      ...empty,
      category: "stock",
      product_id: "LW-004",
      color: "ブラック",
      size: "2",
      new_customer_name: "山田花子",
      new_details: "在庫を確認してほしい",
      new_contact_value: "hanako@example.com",
    });
    assert.equal(out.status, "complete");
    assert.equal(
      out.summary,
      "在庫を確認してほしい（商品：LW-004・ブラック・2）",
    );
  });

  it('登録APIに送るJSONは、"を含む内容でも壊れない', () => {
    const out = collect({
      ...empty,
      category: "stock",
      product_id: "LW-004",
      color: "ブラック",
      size: "2",
      system_stock: "3",
      conversation_id: "conv-1",
      new_customer_name: "山田花子",
      new_details: '"黒の2"を取り置きしたい',
      new_contact_value: "hanako@example.com",
    });
    assert.deepEqual(JSON.parse(String(out.request_body)), {
      category: "stock",
      summary: '"黒の2"を取り置きしたい（商品：LW-004・ブラック・2）',
      customer_name: "山田花子",
      contact_method: "email",
      contact_value: "hanako@example.com",
      conversation_id: "conv-1",
      order_number: "",
      preferred_time: "",
      product_id: "LW-004",
      color: "ブラック",
      size: "2",
      system_stock: "3",
    });
  });

  it("在庫確認・入荷以外では、前に調べた商品を使わない", () => {
    const out = collect({
      ...empty,
      category: "order_change",
      product_id: "LW-004",
      color: "ブラック",
      size: "2",
      system_stock: "3",
      details: "キャンセルしたい",
    });
    assert.equal(out.summary, "キャンセルしたい");
    assert.equal(JSON.parse(String(out.request_body)).product_id, "");
  });

  it("あとから足した内容は前の内容につなげる", () => {
    const out = collect({
      ...empty,
      category: "complaint",
      details: "差額を返してほしい",
      new_details: "昨日買ったコート",
    });
    assert.equal(out.details, "差額を返してほしい。昨日買ったコート");
  });
});

describe("在庫の結果を整理（docs/test-questions.mdの在庫確認）", () => {
  // 在庫APIのレスポンスの形（docs/api.md）
  const response = (data: Record<string, unknown>, status = 200) => ({
    body: JSON.stringify(data),
    status_code: status,
  });
  const product = {
    id: "PF-001",
    name: "スビンコットン クルーネックTシャツ",
    brand: "PLAINFOLD",
    price: 7700,
  };

  it("Z-1：色とサイズが決まって在庫0なら、入荷のお知らせ（restock）を提案する", () => {
    const out = stockResult(
      response({
        found: true,
        product,
        requested: { color: "ブラック", size: "M" },
        color_offered: true,
        size_offered: true,
        items: [{ color: "ブラック", size: "M", quantity: 0 }],
        message: "（略）在庫がありません（0点）。",
        note: "システム上の在庫数です。",
      }),
    );
    assert.equal(out.handoff_category, "restock");
    assert.equal(out.next_stage, "offered");
    assert.equal(out.system_stock, "0");
    assert.equal(out.product_id, "PF-001");
  });

  it("Z-2：在庫ありなら、スタッフの確認（stock）を提案する", () => {
    const out = stockResult(
      response({
        found: true,
        product: { ...product, id: "LW-004" },
        requested: { color: "ブラック", size: "2" },
        items: [{ color: "ブラック", size: "2", quantity: 3 }],
        message: "（略）在庫が3点あります。",
      }),
    );
    assert.equal(out.handoff_category, "stock");
    assert.equal(out.system_stock, "3");
    assert.equal(out.size, "2");
  });

  it("Z-4：サイズがFREEだけの小物は、色だけで決まり、在庫数とサイズを引き継ぐ", () => {
    const out = stockResult(
      response({
        found: true,
        product: { ...product, id: "RW-005" },
        requested: { color: "ブラック", size: null },
        color_offered: true,
        size_offered: true,
        items: [{ color: "ブラック", size: "FREE", quantity: 1 }],
        message: "（略）の在庫の一覧です。",
      }),
    );
    assert.equal(out.handoff_category, "stock");
    assert.equal(out.system_stock, "1");
    assert.equal(out.color, "ブラック");
    assert.equal(out.size, "FREE");
    assert.match(String(out.message), /ブラック・FREE：1点/); // APIの文に在庫数がないので、一覧で伝える
  });

  it("色とサイズが決まっていなければ、在庫の一覧を案内に入れる", () => {
    const out = stockResult(
      response({
        found: true,
        product,
        requested: { color: null, size: null },
        items: [
          { color: "ホワイト", size: "S", quantity: 5 },
          { color: "ブラック", size: "M", quantity: 0 },
        ],
        message: "（略）の在庫の一覧です。",
      }),
    );
    assert.equal(out.handoff_category, "stock");
    assert.equal(out.system_stock, "");
    assert.match(String(out.message), /ホワイト・S：5点\nブラック・M：0点/);
  });

  it("Z-5：展開していない色なら引き継がない", () => {
    const out = stockResult(
      response({
        found: true,
        product,
        requested: { color: "ネイビー", size: null },
        color_offered: false,
        items: [],
        message: "（略）",
      }),
    );
    assert.equal(out.handoff_category, "");
    assert.equal(out.next_stage, "");
    assert.equal(out.color, "");
  });

  it("商品が見つからない・APIの失敗", () => {
    assert.equal(
      stockResult(
        response({
          found: false,
          candidates: [],
          message: "見つかりませんでした",
        }),
      ).status,
      "not_found",
    );
    assert.equal(
      stockResult(response({ error: "unauthorized" }, 401)).status,
      "error",
    );
    assert.equal(
      stockResult({ body: "壊れた本文", status_code: 200 }).status,
      "not_found",
    );
  });
});

describe("登録の結果を整理", () => {
  it("C-2：営業時間外に登録できたら、受付番号・返答期限と、キャンセルの注意書きを出す", () => {
    const out = registerResult({
      next_open_label: "12月21日（月）",
      body: JSON.stringify({
        inquiry_id: "Q-261219-001",
        category: "order_change",
        category_label: "注文の変更・キャンセル",
        due_label: "翌営業日の12月21日（月）中",
        after_hours: true,
      }),
      status_code: 201,
    });
    assert.deepEqual(out, {
      ok: "yes",
      inquiry_id: "Q-261219-001",
      category_label: "注文の変更・キャンセル",
      due_label: "翌営業日の12月21日（月）中",
      after_hours: "yes",
      note: "ただいま営業時間外のため、スタッフの確認は12月21日（月）の10時以降になります。確認までに発送準備に入った場合は、キャンセル・変更を承れないことがあります。",
    });
  });

  it("営業時間内なら注意書きはない", () => {
    const out = registerResult({
      next_open_label: "12月17日（木）",
      body: JSON.stringify({
        inquiry_id: "Q-261216-001",
        category: "stock",
        after_hours: false,
      }),
      status_code: 201,
    });
    assert.equal(out.note, "");
  });

  it("失敗したらok：no", () => {
    assert.equal(
      registerResult({
        body: JSON.stringify({ error: "invalid_body" }),
        status_code: 400,
      }).ok,
      "no",
    );
  });
});

describe("資料をそろえる", () => {
  const hit = (dataset: { id: string }, content: string) => ({
    content,
    metadata: { dataset_id: dataset.id },
  });
  const rulesOnly = loadCodeNode("docs.js", [RULES]);
  const both = loadCodeNode("docs.js", [PRODUCTS, RULES]);

  it("検索で見つかれば、その部分だけを渡す", () => {
    const chunks = [hit(RULES, "送料の説明"), hit(RULES, "支払いの説明")];
    assert.deepEqual(rulesOnly({ chunks }), {
      text: "送料の説明\n\n支払いの説明",
      source: "search",
    });
  });

  it("検索の結果が空なら（ナレッジが無効のとき）、資料の全文を渡す", () => {
    for (const chunks of [[], null, undefined]) {
      const out = rulesOnly({ chunks });
      assert.equal(out.source, "full");
      assert.equal(out.text, knowledgeText(RULES));
      assert.match(String(out.text), /送料は全国一律660円/);
    }
    const { text } = both({ chunks: [] });
    assert.equal(text, `${knowledgeText(PRODUCTS)}\n\n${knowledgeText(RULES)}`);
  });

  it("商品だけが無効で、ルールしか見つからないときは、商品の全文を足す", () => {
    const out = both({ chunks: [hit(RULES, "送料の説明")] });
    assert.equal(out.source, "full");
    assert.equal(out.text, `送料の説明\n\n${knowledgeText(PRODUCTS)}`);
  });

  it("商品が見つかれば、ルールが見つからなくても全文は足さない", () => {
    const out = both({ chunks: [hit(PRODUCTS, "ワッチキャップの説明")] });
    assert.deepEqual(out, { text: "ワッチキャップの説明", source: "search" });
  });

  it("資料の全文に、生成したファイルの注意書きは入れない", () => {
    assert.match(knowledgeText(PRODUCTS), /^# 商品データ/);
  });
});
