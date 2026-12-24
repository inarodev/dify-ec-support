import {
  answer,
  assigner,
  clear,
  codeNode,
  conversation,
  field,
  http,
  ifElse,
  ifFound,
  judge,
  llm,
  overwrite,
  prompt,
  QUERY,
  retrieval,
  type Selector,
  setText,
} from "@/dify/nodes";
import { CATEGORY_CODES, categoryLabel } from "@/lib/categories";
import type { LogResult } from "@/schemas/conversation-log";

// Difyで作ったナレッジのID（docs/dify-setup.md）
const DATASETS = {
  rules: "c8f47fad-9a3d-4184-a0eb-88534a499281", // ショップのルール
  products: "dcb900d9-73c9-4e6a-91b1-74700faed494", // 商品データ
};

type Data = Record<string, unknown>;
type NodeSpec = { id: string; col: number; row: number; data: Data };
type EdgeSpec = { source: string; sourceHandle: string; target: string };

// 「スタッフ対応の希望」は、直前の分類で聞き取りを始めるためのもので、アプリの分類にはない
export const CLASSIFY_CLASSES = [
  ...CATEGORY_CODES.filter((code) => code !== "other").map((code) => ({
    id: code,
    name: categoryLabel(code),
  })),
  { id: "staff", name: "スタッフ対応の希望" },
  { id: "other", name: categoryLabel("other") },
];

export const CONVERSATION_VARIABLES: [string, string][] = [
  [
    "stage",
    "会話の段階。空：通常、offered：スタッフ対応を提案中、collecting：聞き取り中",
  ],
  ["handoff_category", "提案中・聞き取り中の分類のコード"],
  [
    "last_category",
    "直前の分類のコード（「スタッフ対応の希望」と会話ログで使う）",
  ],
  ["customer_name", "聞き取った名前"],
  ["order_number", "聞き取った注文番号"],
  ["details", "聞き取った問い合わせの内容"],
  ["contact_method", "連絡方法（email・phone）"],
  ["contact_value", "メールアドレスか電話番号"],
  ["preferred_time", "電話がつながりやすい時間帯"],
  ["product_id", "在庫を調べた商品の品番"],
  ["color", "在庫を調べた色"],
  ["size", "在庫を調べたサイズ"],
  ["system_stock", "在庫を調べたときのシステム上の在庫数"],
];

const COLLECTED = [
  "customer_name",
  "order_number",
  "details",
  "contact_method",
  "contact_value",
  "preferred_time",
];
// 新しい問い合わせで消す項目。名前と連絡先は、次の問い合わせでも使えるように残す
const TOPIC = ["details", "order_number"];
const PRODUCT = ["product_id", "color", "size", "system_stock"];

function logBody(result: LogResult): string {
  return [
    "{",
    '  "conversation_id": "{{#sys.conversation_id#}}",',
    '  "category": "{{#conversation.last_category#}}",',
    `  "result": "${result}"`,
    "}",
  ].join("\n");
}

export function buildGraph() {
  const nodes: NodeSpec[] = [];
  const edges: EdgeSpec[] = [];
  const add = (id: string, col: number, row: number, data: Data) =>
    nodes.push({ id, col, row, data });
  const link = (source: string, target: string, sourceHandle = "source") =>
    edges.push({ source, sourceHandle, target });
  const chain = (...ids: string[]) =>
    ids.slice(1).forEach((id, i) => link(ids[i], id));

  // チャットフローはメッセージごとに最初から動くので、毎回、会話の段階で行き先を変える
  add("start", 0, 4, { type: "start", title: "開始", desc: "", variables: [] });
  add("clock", 1, 4, codeNode("日時と営業日", "clock.js", {}));
  add(
    "stage",
    2,
    4,
    ifElse("会話の段階", conversation("stage"), ["collecting", "offered"]),
  );
  chain("start", "clock", "stage");
  link("stage", "collect_check", "collecting");
  link("stage", "decide", "offered");
  link("stage", "classify", "false");

  // 会話変数は失敗する前のままなので、お客さんが送り直せば続きから進む
  add(
    "answer_busy",
    6,
    11,
    answer("回答：混み合っている", prompt("answer-busy.md")),
  );
  const judged = (id: string, next: string) => {
    link(id, next);
    link(id, "answer_busy", "fail-branch");
  };

  // 聞き取り中。どれにも当たらなければ、聞き取りへの返事として続ける
  add(
    "collect_check",
    3,
    9,
    judge(
      "聞き取りへの返事か",
      "collect-check.md",
      [
        {
          name: "choice",
          description: "選んだもの",
          options: ["聞き取りへの返事", "別の質問", "やめたい"],
        },
      ],
      4,
    ),
  );
  add(
    "collect_branch",
    4,
    9,
    ifElse("聞き取りへの返事かで分ける", field("collect_check", "choice"), [
      ["other", "別の質問"],
      ["stop", "やめたい"],
    ]),
  );
  judged("collect_check", "collect_branch");
  link("collect_branch", "classify", "other");
  link("collect_branch", "reset_stop", "stop");
  link("collect_branch", "extract", "false");

  // スタッフ対応の提案中。どれにも当たらなければ、別の質問として分類し直す
  add(
    "decide",
    3,
    7,
    judge(
      "スタッフ対応を希望するか",
      "decide.md",
      [
        {
          name: "choice",
          description: "選んだもの",
          options: [
            "スタッフ対応を希望する",
            "希望しない・解決した",
            "別の質問",
          ],
        },
      ],
      4,
    ),
  );
  add(
    "decide_branch",
    4,
    7,
    ifElse("スタッフ対応を希望するかで分ける", field("decide", "choice"), [
      ["yes", "スタッフ対応を希望する"],
      ["no", "希望しない・解決した"],
    ]),
  );
  judged("decide", "decide_branch");
  link("decide_branch", "extract", "yes");
  link("decide_branch", "reset_offer", "no");
  link("decide_branch", "classify", "false");
  add(
    "reset_offer",
    5,
    9,
    assigner("提案を取り下げる", [clear("stage"), clear("handoff_category")]),
  );
  add(
    "answer_decline",
    6,
    9,
    answer("回答：承知しました", prompt("answer-decline.md")),
  );
  chain("reset_offer", "answer_decline", "log");

  add(
    "classify",
    4,
    1,
    judge(
      "質問の分類",
      "classify.md",
      [
        {
          name: "category",
          description: "分類の名前",
          options: CLASSIFY_CLASSES.map((c) => c.name),
        },
      ],
      6,
    ),
  );
  add(
    "route",
    5,
    2,
    codeNode("分類を整理", "route.js", {
      class_name: field("classify", "category"),
      last_category: conversation("last_category"),
    }),
  );
  judged("classify", "route");
  add(
    "group",
    6,
    2,
    ifElse(
      "動きのグループ",
      ["route", "group"],
      ["answer_rules", "answer_products", "collect", "offer", "stock"],
    ),
  );
  link("route", "group");

  // Difyの無料プランは、7日間使われないナレッジを自動で無効にする。そのときは検索の結果が空になる
  add(
    "answer_no_docs",
    9,
    -1,
    answer("回答：資料を確認できない", prompt("answer-no-docs.md")),
  );
  link("answer_no_docs", "save_route");

  add("kr_rules", 7, 0, retrieval("知識検索：ルール", [DATASETS.rules], QUERY));
  add("found_rules", 8, 0, ifFound("ルールの資料があるか", "kr_rules"));
  add(
    "llm_rules",
    9,
    0,
    llm("LLM：FAQ・発送日の確認", "answer-rules.md", "kr_rules"),
  );
  add(
    "answer_rules",
    10,
    0,
    answer("回答：FAQ・発送日の確認", "{{#llm_rules.text#}}"),
  );
  link("group", "kr_rules", "answer_rules");
  chain("kr_rules", "found_rules");
  link("found_rules", "llm_rules", "found");
  link("found_rules", "answer_no_docs", "false");
  chain("llm_rules", "answer_rules", "save_route");

  // 商品とルールをまとめて検索すると、商品だけが無効でも結果が空にならないので、先に商品だけで確かめる
  add(
    "kr_product_check",
    7,
    1,
    retrieval("知識検索：商品があるか", [DATASETS.products], QUERY),
  );
  add(
    "found_products",
    8,
    1,
    ifFound("商品の資料があるか", "kr_product_check"),
  );
  add(
    "kr_products",
    9,
    1,
    retrieval(
      "知識検索：商品・ルール",
      [DATASETS.products, DATASETS.rules],
      QUERY,
    ),
  );
  add(
    "llm_products",
    10,
    1,
    llm("LLM：商品相談", "answer-products.md", "kr_products"),
  );
  add(
    "answer_products",
    11,
    1,
    answer("回答：商品相談", "{{#llm_products.text#}}"),
  );
  link("group", "kr_product_check", "answer_products");
  chain("kr_product_check", "found_products");
  link("found_products", "kr_products", "found");
  link("found_products", "answer_no_docs", "false");
  chain("kr_products", "llm_products", "answer_products", "save_route");

  add(
    "kr_offer",
    7,
    2,
    retrieval("知識検索：ルール（案内）", [DATASETS.rules], QUERY),
  );
  add("found_offer", 8, 2, ifFound("ルールの資料があるか（案内）", "kr_offer"));
  add(
    "offer_no_docs",
    11,
    2,
    answer("回答：資料を確認できない（提案）", prompt("offer-no-docs.md")),
  );
  add(
    "llm_offer",
    9,
    2,
    llm("LLM：案内と、スタッフ対応の提案", "offer.md", "kr_offer"),
  );
  add(
    "answer_offer",
    10,
    2,
    answer("回答：案内と提案", "{{#llm_offer.text#}}"),
  );
  link("group", "kr_offer", "offer");
  chain("kr_offer", "found_offer");
  link("found_offer", "llm_offer", "found");
  link("found_offer", "offer_no_docs", "false");
  chain("llm_offer", "answer_offer", "save_route");
  link("offer_no_docs", "save_route");

  add("llm_other", 8, 3, llm("LLM：その他", "other.md"));
  add("answer_other", 9, 3, answer("回答：その他", "{{#llm_other.text#}}"));
  link("group", "llm_other", "false");
  chain("llm_other", "answer_other", "save_route");

  // 新しい話題なので、前の注文番号と調べた商品は消す。
  // 内容を今回の質問にするのは、提案に「お願いします」と名前だけ返されたとき、内容を聞き直さないため
  add(
    "save_route",
    12,
    1.5,
    assigner("会話変数の更新（分類の結果）", [
      overwrite("stage", ["route", "next_stage"]),
      overwrite("handoff_category", ["route", "handoff_category"]),
      overwrite("last_category", ["route", "category"]),
      overwrite("details", QUERY),
      clear("order_number"),
      ...PRODUCT.map(clear),
    ]),
  );
  link("save_route", "log");

  add(
    "stock_params",
    7,
    4,
    judge(
      "商品・色・サイズを取り出す",
      "stock-params.md",
      [
        {
          name: "product",
          description:
            "商品の品番か、ブランド名・商品名を含むお客様の言い方。なければ空文字",
        },
        {
          name: "color",
          description: "色（お客様の言い方のまま）。なければ空文字",
        },
        {
          name: "size",
          description: "サイズ（お客様の言い方のまま）。なければ空文字",
        },
      ],
      6,
    ),
  );
  add(
    "stock_api",
    8,
    4,
    http("HTTP：在庫API", "get", "/api/stock", {
      params: ["product", "color", "size"]
        .map((name) => `${name}:{{#stock_params.structured_output.${name}#}}`)
        .join("\n"),
    }),
  );
  add(
    "stock_result",
    9,
    4,
    codeNode(
      "在庫の結果を整理",
      "stock_result.js",
      {
        body: ["stock_api", "body"],
        status_code: ["stock_api", "status_code"],
      },
      ["status_code"],
    ),
  );
  add("llm_stock", 10, 4, llm("LLM：在庫の案内", "stock.md"));
  add(
    "answer_stock",
    11,
    4,
    answer("回答：在庫の案内", "{{#llm_stock.text#}}"),
  );
  add(
    "save_stock",
    12,
    4,
    assigner("会話変数の更新（在庫）", [
      overwrite("stage", ["stock_result", "next_stage"]),
      overwrite("handoff_category", ["stock_result", "handoff_category"]),
      overwrite("last_category", ["route", "category"]),
      overwrite("details", QUERY), // 分類の結果と同じく、今回の質問を内容にする
      clear("order_number"),
      ...PRODUCT.map((name) => overwrite(name, ["stock_result", name])),
    ]),
  );
  link("group", "stock_params", "stock");
  judged("stock_params", "stock_api");
  chain(
    "stock_api",
    "stock_result",
    "llm_stock",
    "answer_stock",
    "save_stock",
    "log",
  );

  add(
    "start_collect",
    7,
    5.5,
    assigner("聞き取りを始める", [
      setText("stage", "collecting"),
      overwrite("handoff_category", ["route", "handoff_category"]),
      overwrite("last_category", ["route", "category"]),
      ...TOPIC.map(clear),
    ]),
  );
  link("group", "start_collect", "collect");
  link("start_collect", "extract");

  add(
    "extract",
    8,
    7,
    judge("聞き取り", "extract.md", [
      {
        name: "new_customer_name",
        description: "お客様の名前（名前の部分だけ）。なければ空文字",
      },
      {
        name: "new_order_number",
        description: "注文番号（例：A-0001）。なければ空文字",
      },
      {
        name: "new_details",
        description: "問い合わせの内容を1〜2文に要約したもの。なければ空文字",
      },
      {
        name: "new_contact_method",
        description: "希望する連絡方法（「メール」か「電話」）。なければ空文字",
      },
      {
        name: "new_contact_value",
        description: "メールアドレスか電話番号。なければ空文字",
      },
      {
        name: "new_preferred_time",
        description: "電話がつながりやすい時間帯。なければ空文字",
      },
    ]),
  );
  const collectInputs: Record<string, Selector> = {
    category: conversation("handoff_category"),
    conversation_id: ["sys", "conversation_id"],
  };
  for (const name of [...COLLECTED, ...PRODUCT])
    collectInputs[name] = conversation(name);
  for (const name of COLLECTED)
    collectInputs[`new_${name}`] = field("extract", `new_${name}`);
  add(
    "collect",
    9,
    7,
    codeNode("聞き取った内容をまとめる", "collect.js", collectInputs),
  );
  add(
    "collect_status",
    10,
    7,
    ifElse("聞き取りの状況", ["collect", "status"], ["complete"]),
  );
  judged("extract", "collect");
  chain("collect", "collect_status");

  const saveCollected = [
    setText("stage", "collecting"),
    ...COLLECTED.map((name) => overwrite(name, ["collect", name])),
  ];
  const resetAll = [
    clear("stage"),
    clear("handoff_category"),
    ...COLLECTED.map(clear),
    ...PRODUCT.map(clear),
  ];

  // やめたいかを聞き取りのLLMで判定すると、「注文をキャンセルしたい」を読み違えるので、collect_checkで分ける
  add("reset_stop", 11, 5.5, assigner("聞き取りを取りやめる", resetAll));
  add(
    "answer_cancel",
    12,
    5.5,
    answer("回答：取りやめ", prompt("answer-cancel.md")),
  );
  chain("reset_stop", "answer_cancel", "log");

  add("save_collect", 11, 7, assigner("聞き取った内容を保存", saveCollected));
  add(
    "kr_ask",
    12,
    7,
    retrieval(
      "知識検索：ルール（聞き取り）",
      [DATASETS.rules],
      ["collect", "category_label"],
    ),
  );
  add("llm_ask", 13, 7, llm("LLM：足りない項目を聞く", "ask.md", "kr_ask"));
  add(
    "answer_ask",
    14,
    7,
    answer("回答：足りない項目を聞く", "{{#llm_ask.text#}}"),
  );
  link("collect_status", "save_collect", "false");
  chain("save_collect", "kr_ask", "llm_ask", "answer_ask", "log");

  add(
    "register_api",
    11,
    8.5,
    http("HTTP：問い合わせ登録API", "post", "/api/inquiries", {
      body: "{{#collect.request_body#}}",
    }),
  );
  add(
    "register_result",
    12,
    8.5,
    codeNode(
      "登録の結果を整理",
      "register_result.js",
      {
        body: ["register_api", "body"],
        status_code: ["register_api", "status_code"],
        next_open_label: ["clock", "next_open_label"],
      },
      ["status_code"],
    ),
  );
  add(
    "register_ok",
    13,
    8.5,
    ifElse("登録できたか", ["register_result", "ok"], ["yes"]),
  );
  link("collect_status", "register_api", "complete");
  chain("register_api", "register_result", "register_ok");

  add("reset_done", 14, 8.5, assigner("登録したので会話変数を戻す", resetAll));
  add(
    "answer_summary",
    15,
    8.5,
    answer("回答：受付内容のまとめ", prompt("answer-summary.md")),
  );
  add(
    "log_handoff",
    16,
    8.5,
    http("HTTP：会話ログ（引き継ぎ）", "post", "/api/conversation-logs", {
      body: logBody("handed_off"),
    }),
  );
  link("register_ok", "reset_done", "yes");
  chain("reset_done", "answer_summary", "log_handoff");

  // 登録に失敗しても、もう一度送れば登録できるように、聞き取った内容は残す
  add(
    "save_retry",
    14,
    10,
    assigner("聞き取った内容を保存（登録の失敗）", saveCollected),
  );
  add(
    "answer_register_error",
    15,
    10,
    answer("回答：登録の失敗", prompt("answer-register-error.md")),
  );
  link("register_ok", "save_retry", "false");
  chain("save_retry", "answer_register_error", "log");

  add(
    "log",
    16,
    4,
    http("HTTP：会話ログ", "post", "/api/conversation-logs", {
      body: logBody("resolved"),
    }),
  );

  return { nodes, edges };
}
