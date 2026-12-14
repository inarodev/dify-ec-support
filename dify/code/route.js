// Difyのコードノード「分類を整理」（JavaScript）
// 分類のLLMが選んだ分類の名前を、APIで使う分類のコードと、フローの分岐に使う「動きのグループ」に変える。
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

// 分類のコード → 日本語の名前
const LABELS = {};
Object.keys(CLASSES).forEach((name) => {
  if (CLASSES[name].code) LABELS[CLASSES[name].code] = name;
});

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

// class_name：分類のLLMが選んだ名前、last_category：会話変数（直前の分類のコード）
// next_stage：次の会話の段階（collecting：聞き取り中、offered：提案中、空：通常）
function main({ class_name, last_category }) {
  const found = CLASSES[String(class_name || "").trim()] || CLASSES["その他"];

  // 「担当者と話したい」：直前の分類が引き継げるものなら、その分類で聞き取りを始める
  if (found.group === "staff") {
    if (HANDOFF.indexOf(last_category) !== -1) {
      return {
        category: last_category,
        category_label: LABELS[last_category],
        group: "collect",
        handoff_category: last_category,
        next_stage: "collecting",
      };
    }
    // 直前の用件がわからないときは、用件を聞く（その他の回答で扱う）
    return { category: "other", category_label: "その他", group: "other", handoff_category: "", next_stage: "" };
  }

  const handoff = HANDOFF.indexOf(found.code) !== -1 ? found.code : "";
  // 次の会話の段階。在庫確認は在庫を調べてから決める（在庫の結果を整理のノード）
  const nextStage = found.group === "collect" ? "collecting" : found.group === "offer" ? "offered" : "";
  return {
    category: found.code,
    category_label: LABELS[found.code],
    group: found.group,
    handoff_category: handoff,
    next_stage: nextStage,
  };
}
