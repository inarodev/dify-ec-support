// Difyのコードノード「資料をそろえる」（JavaScript）
// ナレッジの検索結果をつなげて、LLMに渡す資料にする。検索で見つからなければ、代わりに資料の全文を渡す。
// Difyの無料プランは、7日間使われないナレッジを自動で無効にする。資料が空のままだと、LLMが金額などを作って答えてしまう。
// DATASETSには、DSLを作るときに、検索するナレッジのIDと全文（knowledge/）が入る。1つ目が主な資料。

const DATASETS = /* @datasets */ [];

// chunks：知識検索の結果
// source：どちらの資料を使ったか（search：検索結果だけ、full：全文も使った）。Difyの実行ログで確かめるためのもの
function main({ chunks }) {
  const hits = Array.isArray(chunks) ? chunks : [];
  const found = hits.map((hit) => (hit.metadata || {}).dataset_id);

  // 2つのナレッジをまとめて検索したときは、主な資料だけが無効になっていないかも見る
  const missing = hits.length === 0 ? DATASETS : DATASETS.slice(0, 1).filter((d) => found.indexOf(d.id) === -1);

  return {
    text: hits.map((hit) => hit.content || "").concat(missing.map((d) => d.text)).join("\n\n"),
    source: missing.length > 0 ? "full" : "search",
  };
}
