// Difyのコードノード「分類を整理」（JavaScript）
// 質問分類器のクラス名を、APIで使う分類のコードと、フローの分岐に使う「動きのグループ」に変える。
// グループ：answer_rules（ルールで答える）、answer_products（商品データで答える）、collect（すぐ聞き取る）、
//           offer（案内してスタッフ対応を提案）、stock（在庫を調べる）、other（範囲外・用件がわからない）

const CLASSES = {
  "FAQ": { code: "faq", group: "answer_rules" },
  "商品相談": { code: "product", group: "answer_products" },
  "発送日の確認": { code: "shipping_date", group: "answer_rules" },
  "注文の変更・キャンセル": { code: "order_change", group: "collect" },
  "配送トラブル": { code: "delivery_trouble", group: "collect" },
  "誤配送・不良": { code: "wrong_or_defective", group: "collect" },
  "返品・交換": { code: "return_exchange", group: "offer" },
  "在庫確認": { code: "stock", group: "stock" },
  "入荷・予約": { code: "restock", group: "offer" },
  "アカウント・システム": { code: "account", group: "offer" },
  "要望・クレーム": { code: "complaint", group: "offer" },
  "スタッフ対応の希望": { code: "", group: "staff" },
  "その他": { code: "other", group: "other" },
};

// 人に引き継げる分類
const HANDOFF = [
  "order_change",
  "delivery_trouble",
  "wrong_or_defective",
  "return_exchange",
  "stock",
  "restock",
  "account",
  "complaint",
];

// class_name：質問分類器の出力、last_category：会話変数（直前の分類のコード）
function main({ class_name, last_category }) {
  const found = CLASSES[String(class_name || "").trim()] || CLASSES["その他"];

  // 「担当者と話したい」：直前の分類が引き継げるものなら、その分類で聞き取りを始める
  if (found.group === "staff") {
    if (HANDOFF.indexOf(last_category) !== -1) {
      return { category: last_category, group: "collect", handoff_category: last_category };
    }
    // 直前の用件がわからないときは、用件を聞く（その他の回答で扱う）
    return { category: "other", group: "other", handoff_category: "" };
  }

  const handoff = HANDOFF.indexOf(found.code) !== -1 ? found.code : "";
  return { category: found.code, group: found.group, handoff_category: handoff };
}
