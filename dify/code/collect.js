// Difyのコードノード「聞き取った内容をまとめる」（JavaScript）
// 会話変数にある「これまでに聞き取った内容」と、パラメーター抽出で今回のメッセージから取り出した内容を合わせ、
// 足りない項目と、問い合わせ登録APIに送れるかどうかを決める。
// 入力のnew_〜がパラメーター抽出の結果、conversation_idがDifyの会話ID、それ以外が会話変数。

const LABELS = {
  order_change: "注文の変更・キャンセル",
  delivery_trouble: "配送トラブル",
  wrong_or_defective: "誤配送・不良",
  return_exchange: "返品・交換",
  stock: "在庫確認",
  restock: "入荷・予約",
  account: "アカウント・システム",
  complaint: "要望・クレーム",
};

// 注文番号が必要な分類
const NEEDS_ORDER_NUMBER = ["order_change", "delivery_trouble", "wrong_or_defective", "return_exchange"];

// APIと同じ形のチェック（メールはzodの既定の正規表現と同じ）
const EMAIL = /^(?!\.)(?!.*\.\.)([a-z0-9_'+\-.]*)[a-z0-9_+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i;

function text(value) {
  return value === undefined || value === null ? "" : String(value).normalize("NFKC").trim();
}

function normalizeMethod(value) {
  const s = text(value).toLowerCase();
  if (/メール|mail/.test(s)) return "email";
  if (/電話|でんわ|phone|tel/.test(s)) return "phone";
  return "";
}

function isPhone(value) {
  const digits = value.replace(/\D/g, "");
  return /^[0-9+\-() ]+$/.test(value) && digits.length >= 10 && digits.length <= 15;
}

function isTrue(value) {
  return value === true || /^(true|yes|はい)$/i.test(text(value));
}

// Difyのコードノードは、宣言した出力がすべてそろっていないとエラーになるので、どの場合も同じ項目を返す
function main(inputs) {
  const category = text(inputs.category);

  // 新しく取り出せた値があれば上書きする（言い直しを優先するため）。内容だけは前の内容に足す
  const pick = (key) => text(inputs["new_" + key]) || text(inputs[key]);
  const name = pick("customer_name").slice(0, 100);
  const orderNumber = pick("order_number").toUpperCase().slice(0, 50);
  const preferredTime = pick("preferred_time").slice(0, 100);
  const oldDetails = text(inputs.details);
  const newDetails = text(inputs.new_details);
  const details = (
    oldDetails && newDetails && oldDetails.indexOf(newDetails) === -1
      ? oldDetails + "。" + newDetails
      : oldDetails || newDetails
  ).slice(0, 900);

  // 連絡方法は、言い方と連絡先の中身から決める（「hanako@example.com」ならメール）
  let contactValue = pick("contact_value").slice(0, 200);
  let method = normalizeMethod(inputs.new_contact_method) || normalizeMethod(inputs.contact_method);
  if (contactValue.indexOf("@") !== -1) method = "email";
  else if (!method && isPhone(contactValue)) method = "phone";

  const problems = [];
  if (contactValue && method === "email" && !EMAIL.test(contactValue)) {
    problems.push("メールアドレスの形が正しくないようです");
    contactValue = "";
  }
  if (contactValue && method === "phone" && !isPhone(contactValue)) {
    problems.push("電話番号の形が正しくないようです");
    contactValue = "";
  }

  const missing = [];
  if (!name) missing.push("お名前");
  if (NEEDS_ORDER_NUMBER.indexOf(category) !== -1 && !orderNumber) missing.push("注文番号");
  if (!details) missing.push("お問い合わせの内容");
  if (!method) missing.push(contactValue ? "ご連絡方法（メールか電話）" : "ご連絡方法（メールか電話）とご連絡先");
  else if (!contactValue) missing.push(method === "email" ? "メールアドレス" : "電話番号");
  if (method === "phone" && !preferredTime) missing.push("お電話がつながりやすい時間帯");

  // 商品は在庫確認・入荷のときだけ使う（前の話題で調べた商品が、別の問い合わせに入らないようにするため）
  const withProduct = category === "stock" || category === "restock";
  const productId = withProduct ? text(inputs.product_id) : "";
  const color = withProduct ? text(inputs.color) : "";
  const size = withProduct ? text(inputs.size) : "";
  const product = productId ? "（商品：" + [productId, color, size].filter(Boolean).join("・") + "）" : "";

  let status = missing.length === 0 ? "complete" : "incomplete";
  if (isTrue(inputs.wants_stop)) status = "stopped";

  // 問い合わせ登録APIに送るJSON。HTTPリクエストのJSONに値を直接埋め込むと、"などの文字で壊れるため、ここで作る
  const requestBody = JSON.stringify({
    category: category,
    summary: details + product,
    customer_name: name,
    contact_method: method,
    contact_value: contactValue,
    conversation_id: text(inputs.conversation_id),
    order_number: orderNumber,
    preferred_time: method === "phone" ? preferredTime : "",
    product_id: productId,
    color: color,
    size: size,
    system_stock: withProduct ? text(inputs.system_stock) : "",
  });

  return {
    status: status,
    missing_text: missing.join("、"),
    problem_text: problems.join("。"),
    customer_name: name,
    order_number: orderNumber,
    details: details,
    contact_method: method,
    contact_label: method === "email" ? "メール" : method === "phone" ? "お電話" : "",
    contact_value: contactValue,
    preferred_time: method === "phone" ? preferredTime : "",
    summary: details + product,
    category_label: LABELS[category] || "",
    request_body: requestBody,
  };
}
