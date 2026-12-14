// Difyのコードノード「在庫の結果を整理」（JavaScript）
// 在庫APIの結果（JSONの文字列）を項目に分け、次の段階と、引き継ぐときの分類を決める。
// - 色とサイズが決まって在庫あり → 在庫確認（stock）として、スタッフの確認を提案する
// - 色とサイズが決まって在庫0 → 入荷・予約（restock）として、入荷のお知らせを提案する
// - 色やサイズがまだ決まっていない → 在庫確認として提案しつつ、色とサイズを聞く
// - 商品が見つからない、展開していない色・サイズ → 引き継がず、案内だけする

function main({ body, status_code }) {
  let data = {};
  try {
    data = JSON.parse(body || "{}");
  } catch {
    data = {};
  }

  const empty = {
    status: "error",
    message: "在庫を確認できませんでした。",
    handoff_category: "",
    next_stage: "",
    product_id: "",
    color: "",
    size: "",
    system_stock: "",
  };
  if (Number(status_code) !== 200) return empty;

  if (!data.found) {
    return Object.assign({}, empty, { status: "not_found", message: data.message || "" });
  }

  const requested = data.requested || {};
  const offered = data.color_offered !== false && data.size_offered !== false;
  const items = Array.isArray(data.items) ? data.items : [];
  const decided = offered && requested.color && requested.size && items.length === 1;
  const quantity = decided ? Number(items[0].quantity) : null;

  let handoff = "";
  if (offered) handoff = quantity === 0 ? "restock" : "stock";

  // 在庫の一覧（色・サイズが決まっていないとき、LLMが案内に使う）
  const list = items.map((i) => i.color + "・" + i.size + "：" + i.quantity + "点").join("\n");

  return {
    status: "found",
    message: (data.message || "") + (list && !decided ? "\n" + list : "") + (data.note ? "\n" + data.note : ""),
    handoff_category: handoff,
    next_stage: handoff ? "offered" : "",
    product_id: data.product ? data.product.id : "",
    color: offered && requested.color ? requested.color : "",
    size: offered && requested.size ? requested.size : "",
    system_stock: quantity === null ? "" : String(quantity),
  };
}
