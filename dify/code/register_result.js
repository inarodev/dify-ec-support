// Difyのコードノード「登録の結果を整理」（JavaScript）
// 問い合わせ登録APIの結果（JSONの文字列）を項目に分け、受付内容のまとめに使えるようにする。
// 回答ノードでは条件で文を出し分けられないので、営業時間外の注意書き（note）もここで文章にする。

// next_open_label：「日時と営業日」の出力（窓口が次に開く日）
function main({ body, status_code, next_open_label }) {
  let data = {};
  try {
    data = JSON.parse(body || "{}");
  } catch {
    data = {};
  }

  const ok = Number(status_code) === 201 && Boolean(data.inquiry_id);
  const afterHours = ok && Boolean(data.after_hours);

  let note = "";
  if (afterHours) {
    note = "ただいま営業時間外のため、スタッフの確認は" + next_open_label + "の10時以降になります。";
    if (data.category === "order_change") {
      note += "確認までに発送準備に入った場合は、キャンセル・変更を承れないことがあります。";
    } else if (data.category === "stock") {
      note += "確認までの間に、店舗で売れてしまう場合があります。";
    }
  }

  return {
    ok: ok ? "yes" : "no",
    inquiry_id: ok ? data.inquiry_id : "",
    category_label: ok ? data.category_label : "",
    due_label: ok ? data.due_label : "",
    after_hours: afterHours ? "yes" : "no",
    note: note,
  };
}
