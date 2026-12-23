import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CATEGORIES,
  type CategoryCode,
  canHandOff,
  categoryLabel,
  priorityOf,
  toCategoryCode,
} from "@/lib/categories";

// docs/api.mdの「分類のコード」の表。実装をコピーせず、仕様書から書き写して突き合わせる
const SPEC: [code: CategoryCode, label: string, handoff: boolean][] = [
  ["faq", "FAQ", false],
  ["product", "商品相談", false],
  ["shipping_date", "発送日の確認", false],
  ["order_change", "注文の変更・キャンセル", true],
  ["delivery_trouble", "配送トラブル", true],
  ["wrong_or_defective", "誤配送・不良", true],
  ["return_exchange", "返品・交換", true],
  ["stock", "在庫確認", true],
  ["restock", "入荷・予約", true],
  ["account", "アカウント・システム", true],
  ["complaint", "要望・クレーム", true],
  ["other", "その他", false],
];

describe("分類の一覧", () => {
  it("仕様書（docs/api.md）の12分類と、コード・名前・引き継ぎの可否が一致する", () => {
    assert.deepEqual(
      Object.entries(CATEGORIES).map(([code, c]) => [code, c.label, c.handoff]),
      SPEC,
    );
  });

  it("名前に重複がない（名前からコードを1つに決められる）", () => {
    const labels = Object.values(CATEGORIES).map((c) => c.label);
    assert.equal(new Set(labels).size, labels.length);
  });
});

describe("toCategoryCode：コードか名前をコードにそろえる", () => {
  it("コードはそのまま返す", () => {
    for (const [code] of SPEC) assert.equal(toCategoryCode(code), code);
  });

  it("日本語の名前はコードにする", () => {
    for (const [code, label] of SPEC) assert.equal(toCategoryCode(label), code);
  });

  it("前後の空白（全角を含む）は無視する", () => {
    assert.equal(toCategoryCode("  order_change\n"), "order_change");
    assert.equal(toCategoryCode("　誤配送・不良　"), "wrong_or_defective");
  });

  it("知らない値・空文字・大文字小文字の違いはnull", () => {
    assert.equal(toCategoryCode("refund"), null);
    assert.equal(toCategoryCode(""), null);
    assert.equal(toCategoryCode("   "), null);
    assert.equal(toCategoryCode("ORDER_CHANGE"), null);
    assert.equal(toCategoryCode("Faq"), null);
  });

  it("オブジェクトが元から持つプロパティ名（toStringなど）を分類と取り違えない", () => {
    // CATEGORIES["toString"]のように引くと、継承した関数が見つかってしまう。Object.hasOwnで防げているかを確かめる
    for (const name of [
      "toString",
      "constructor",
      "__proto__",
      "hasOwnProperty",
      "valueOf",
    ]) {
      assert.equal(toCategoryCode(name), null, name);
    }
  });
});

describe("categoryLabel・canHandOff", () => {
  it("コードから日本語の名前を返す", () => {
    for (const [code, label] of SPEC) assert.equal(categoryLabel(code), label);
  });

  it("人に引き継ぐのは、仕様書で「問い合わせ登録」に○がついた8分類だけ", () => {
    const handoff = SPEC.filter(([code]) => canHandOff(code)).map(
      ([code]) => code,
    );
    assert.deepEqual(handoff, [
      "order_change",
      "delivery_trouble",
      "wrong_or_defective",
      "return_exchange",
      "stock",
      "restock",
      "account",
      "complaint",
    ]);
  });
});

describe("priorityOf：優先度", () => {
  it("誤配送・不良だけhigh、ほかはすべてnormal", () => {
    for (const [code] of SPEC) {
      assert.equal(
        priorityOf(code),
        code === "wrong_or_defective" ? "high" : "normal",
        code,
      );
    }
  });
});
