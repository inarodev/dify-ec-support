// DifyのチャットフローのDSL（dify/inquiry-bot.yml）を組み立てる。
// ノードの形は、Difyのソースコード（web/app/components/workflow/nodes/*/default.ts と graphon）に合わせている。
// 流れはdocs/chatflow-design.md、プロンプトはdify/prompts/、コードノードはdify/code/が元。
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Document, isScalar, visit } from "yaml";
import { codeNodeSource, loadCodeNode } from "./code/source.ts";

const ROOT = join(import.meta.dirname, "..");

export const APP_NAME = "SAMPLE SELECT SHOPチャットサポート";
const API_BASE_URL = "https://dify-ec-support.inaro.workers.dev";

// Difyで作ったナレッジのID（docs/dify-setup.md）
const DATASETS = {
  rules: "c8f47fad-9a3d-4184-a0eb-88534a499281", // ショップのルール
  products: "dcb900d9-73c9-4e6a-91b1-74700faed494", // 商品データ
};

// GeminiはDifyのプラグイン（langgenius/gemini）。Gemini 3.5にはtemperatureがなく、考える深さ（thinking_level）を選ぶ
const GEMINI = "langgenius/gemini/google";
const FLASH_LITE = {
  provider: GEMINI,
  name: "gemini-3.5-flash-lite",
  mode: "chat",
  completion_params: { thinking_level: "Minimal" },
};
// 回答を書くLLMのモデル。最初はGemini 3.5 Flash（考える深さLow）にしたが、
// 混雑（high demand）で応答しないことが続いたため、Flash-Liteにした（2026-12-14）。
// Flashに戻すときは { ...FLASH_LITE, name: "gemini-3.5-flash", completion_params: { thinking_level: "Low" } } にする
const ANSWER_MODEL = FLASH_LITE;

type Data = Record<string, unknown>;
type Selector = string[];
type NodeSpec = { id: string; col: number; row: number; data: Data };
type EdgeSpec = { source: string; sourceHandle: string; target: string };

/** 同じ名前からは毎回同じIDを作る（DSLを作り直しても差分が出ないようにするため） */
export function stableId(name: string): string {
  const h = createHash("sha256").update(`dify-ec-support:${name}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** dify/prompts/のファイルを読み、{{> tone}}を_tone.mdの中身に置き換える */
export function prompt(fileName: string): string {
  const read = (name: string) => readFileSync(join(ROOT, "dify/prompts", name), "utf8").trim();
  return read(fileName).replace("{{> tone}}", read("_tone.md"));
}

// ---- ノードの部品 ----

const conversation = (name: string): Selector => ["conversation", name];
const QUERY: Selector = ["sys", "query"];

function memory(size: number) {
  return {
    query_prompt_template: "{{#sys.query#}}\n\n{{#sys.files#}}",
    role_prefix: { assistant: "", user: "" },
    window: { enabled: true, size },
  };
}

/** コードノード。出力の名前は、main()を空の入力で実行して取り出す（コードと宣言を必ずそろえるため） */
function codeNode(title: string, fileName: string, inputs: Record<string, Selector>, numberInputs: string[] = []) {
  const outputs = Object.keys(loadCodeNode(fileName)({}));
  return {
    type: "code",
    title,
    desc: "",
    code_language: "javascript",
    code: codeNodeSource(fileName),
    variables: Object.entries(inputs).map(([variable, value_selector]) => ({
      variable,
      value_selector,
      value_type: numberInputs.includes(variable) ? "number" : "string",
    })),
    outputs: Object.fromEntries(outputs.map((name) => [name, { type: "string", children: null }])),
  };
}

/** IF/ELSE。条件はどれも「文字列が○○と等しい」。分岐の線はcase_id、どれにも当たらないときは"false" */
function ifElse(title: string, selector: Selector, values: string[]) {
  return {
    type: "if-else",
    title,
    desc: "",
    cases: values.map((value) => ({
      case_id: value,
      id: value,
      logical_operator: "and",
      conditions: [
        {
          id: stableId(`${title}:${value}`),
          varType: "string",
          variable_selector: selector,
          comparison_operator: "is",
          value,
        },
      ],
    })),
  };
}

/** 質問分類器。線はクラスのidから出る。分類に失敗したときは最初のクラスになる */
function classifier(title: string, classes: { id: string; name: string }[], instruction: string, memorySize: number) {
  return {
    type: "question-classifier",
    title,
    desc: "",
    query_variable_selector: QUERY,
    model: FLASH_LITE,
    classes: classes.map((c) => ({ id: c.id, name: c.name, label: c.name })),
    instruction,
    memory: memory(memorySize),
    vision: { enabled: false },
  };
}

type Param = { name: string; description: string; options?: string[] };

/** パラメーター抽出。取り出せなかった項目は空文字になる */
function extractor(title: string, params: Param[], instruction: string, memorySize?: number) {
  return {
    type: "parameter-extractor",
    title,
    desc: "",
    model: FLASH_LITE,
    query: QUERY,
    reasoning_mode: "prompt",
    parameters: params.map((p) => ({
      name: p.name,
      type: p.options ? "select" : "string",
      ...(p.options ? { options: p.options } : {}),
      description: p.description,
      required: false,
    })),
    instruction,
    ...(memorySize ? { memory: memory(memorySize) } : {}),
    vision: { enabled: false },
  };
}

/** 知識検索。ハイブリッド検索を「ウェイト設定」で行う（意味0.7・キーワード0.3、上位4件） */
function retrieval(title: string, datasetIds: string[], query: Selector) {
  return {
    type: "knowledge-retrieval",
    title,
    desc: "",
    dataset_ids: datasetIds,
    query_variable_selector: query,
    query_attachment_selector: [],
    retrieval_mode: "multiple",
    multiple_retrieval_config: {
      top_k: 4,
      score_threshold: null,
      reranking_enable: false,
      reranking_mode: "weighted_score",
      weights: {
        weight_type: "customized",
        vector_setting: {
          vector_weight: 0.7,
          embedding_provider_name: GEMINI,
          embedding_model_name: "gemini-embedding-001",
        },
        keyword_setting: { keyword_weight: 0.3 },
      },
    },
    metadata_filtering_mode: "disabled",
  };
}

/**
 * 回答を書くLLM。Geminiが混み合って失敗したときは、2秒おいて3回までやり直す。
 * それでも失敗したとき（無料枠の上限など）は、混み合っている旨の定型文を返す。
 */
function llm(title: string, promptFile: string, contextNode?: string) {
  return {
    type: "llm",
    title,
    desc: "",
    model: ANSWER_MODEL,
    prompt_template: [{ id: stableId(`${title}:system`), role: "system", text: prompt(promptFile) }],
    context: contextNode
      ? { enabled: true, variable_selector: [contextNode, "result"] }
      : { enabled: false, variable_selector: [] },
    memory: memory(10),
    vision: { enabled: false },
    retry_config: { retry_enabled: true, max_retries: 3, retry_interval: 2000 },
    error_strategy: "default-value",
    default_value: [{ key: "text", type: "string", value: prompt("answer-busy.md") }],
  };
}

function answer(title: string, text: string) {
  return { type: "answer", title, desc: "", answer: text, variables: [] };
}

// 会話変数の更新（変数代入ノード v2）
const overwrite = (name: string, from: Selector) => ({
  variable_selector: conversation(name),
  input_type: "variable",
  operation: "over-write",
  value: from,
});
const setText = (name: string, value: string) => ({
  variable_selector: conversation(name),
  input_type: "constant",
  operation: "set",
  value,
});
const clear = (name: string) => ({
  variable_selector: conversation(name),
  input_type: "variable",
  operation: "clear",
  value: [],
});

function assigner(title: string, items: object[]) {
  return { type: "assigner", title, desc: "", version: "2", items };
}

/**
 * APIを呼ぶHTTPリクエスト。URLとシークレットはDifyの環境変数から入れる。
 * 失敗したときは、本文が空・ステータス0の「デフォルト値」で次へ進み、結果はコードノードで判断する。
 * 登録系（POST）は、二重登録を避けるため再試行しない。
 */
function http(title: string, method: "get" | "post", path: string, opts: { params?: string; body?: string }) {
  return {
    type: "http-request",
    title,
    desc: "",
    method,
    url: `{{#env.API_BASE_URL#}}${path}`,
    authorization: { type: "api-key", config: { type: "bearer", api_key: "{{#env.API_SECRET#}}", header: "" } },
    headers: "",
    params: opts.params ?? "",
    body: opts.body
      ? { type: "json", data: [{ id: stableId(`${title}:body`), key: "", type: "text", value: opts.body }] }
      : { type: "none", data: [] },
    ssl_verify: true,
    timeout: { max_connect_timeout: 0, max_read_timeout: 0, max_write_timeout: 0 },
    variables: [],
    retry_config: { retry_enabled: method === "get", max_retries: 2, retry_interval: 500 },
    error_strategy: "default-value",
    default_value: [
      { key: "body", type: "string", value: "" },
      { key: "status_code", type: "number", value: 0 },
      { key: "headers", type: "object", value: "{}" },
    ],
  };
}

function logBody(result: "resolved" | "handed_off"): string {
  return [
    "{",
    '  "conversation_id": "{{#sys.conversation_id#}}",',
    '  "category": "{{#conversation.last_category#}}",',
    `  "result": "${result}"`,
    "}",
  ].join("\n");
}

// ---- 会話変数・環境変数 ----

export const CONVERSATION_VARIABLES: [string, string][] = [
  ["stage", "会話の段階。空：通常、offered：スタッフ対応を提案中、collecting：聞き取り中"],
  ["handoff_category", "提案中・聞き取り中の分類のコード"],
  ["last_category", "直前の分類のコード（「スタッフ対応の希望」と会話ログで使う）"],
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

const COLLECTED = ["customer_name", "order_number", "details", "contact_method", "contact_value", "preferred_time"];
// 問い合わせごとの項目。新しい話題になったら消す（名前と連絡先は、次の問い合わせでも使えるよう残す）
const TOPIC = ["details", "order_number"];
const PRODUCT = ["product_id", "color", "size", "system_stock"];

// 質問分類器のクラス。名前はroute.jsのCLASSESと同じにする（テストで確かめる）
export const CLASSIFY_CLASSES = [
  { id: "faq", name: "FAQ" },
  { id: "product", name: "商品相談" },
  { id: "shipping_date", name: "発送日の確認" },
  { id: "order_change", name: "注文の変更・キャンセル" },
  { id: "delivery_trouble", name: "配送トラブル" },
  { id: "wrong_or_defective", name: "誤配送・不良" },
  { id: "return_exchange", name: "返品・交換" },
  { id: "stock", name: "在庫確認" },
  { id: "restock", name: "入荷・予約" },
  { id: "account", name: "アカウント・システム" },
  { id: "complaint", name: "要望・クレーム" },
  { id: "staff", name: "スタッフ対応の希望" },
  { id: "other", name: "その他" },
];

// ---- グラフ ----

function buildGraph() {
  const nodes: NodeSpec[] = [];
  const edges: EdgeSpec[] = [];
  const add = (id: string, col: number, row: number, data: Data) => nodes.push({ id, col, row, data });
  const link = (source: string, target: string, sourceHandle = "source") => edges.push({ source, sourceHandle, target });
  const chain = (...ids: string[]) => ids.slice(1).forEach((id, i) => link(ids[i]!, id));

  // 毎回最初に、日時と営業状況を計算し、会話の段階で行き先を変える
  add("start", 0, 4, { type: "start", title: "開始", desc: "", variables: [] });
  add("clock", 1, 4, codeNode("日時と営業日", "clock.js", {}));
  add("stage", 2, 4, ifElse("会話の段階", conversation("stage"), ["collecting", "offered"]));
  chain("start", "clock", "stage");
  link("stage", "collect_check", "collecting");
  link("stage", "decide", "offered");
  link("stage", "classify", "false");

  // 聞き取り中：聞き取りへの返事か、別の質問か、やめたいのか（判定に失敗したときは最初の「返事」になる）
  add(
    "collect_check",
    3,
    9,
    classifier(
      "聞き取りへの返事か",
      [
        { id: "reply", name: "聞き取りへの返事" },
        { id: "other", name: "別の質問" },
        { id: "stop", name: "やめたい" },
      ],
      prompt("collect-check.md"),
      4,
    ),
  );
  link("collect_check", "extract", "reply");
  link("collect_check", "classify", "other");
  link("collect_check", "reset_stop", "stop");

  // 提案中：スタッフ対応を希望するか（判定に失敗したときは最初の「別の質問」になる）
  add(
    "decide",
    3,
    7,
    classifier(
      "スタッフ対応を希望するか",
      [
        { id: "other", name: "別の質問" },
        { id: "yes", name: "スタッフ対応を希望する" },
        { id: "no", name: "希望しない・解決した" },
      ],
      prompt("decide.md"),
      4,
    ),
  );
  link("decide", "classify", "other");
  link("decide", "extract", "yes");
  link("decide", "reset_offer", "no");
  add("reset_offer", 4, 9, assigner("提案を取り下げる", [clear("stage"), clear("handoff_category")]));
  add("answer_decline", 5, 9, answer("回答：承知しました", prompt("answer-decline.md")));
  chain("reset_offer", "answer_decline", "log");

  // 通常：質問を分類し、分類のコードと動きのグループに変える
  add("classify", 4, 1, classifier("質問の分類", CLASSIFY_CLASSES, prompt("classify.md"), 6));
  for (const c of CLASSIFY_CLASSES) link("classify", "route", c.id);
  add(
    "route",
    5,
    2,
    codeNode("分類を整理", "route.js", {
      class_name: ["classify", "class_name"],
      last_category: conversation("last_category"),
    }),
  );
  add(
    "group",
    6,
    2,
    ifElse("動きのグループ", ["route", "group"], ["answer_rules", "answer_products", "collect", "offer", "stock"]),
  );
  link("route", "group");

  // 答える：FAQ・発送日の確認（ルール）、商品相談（商品データとルール）
  add("kr_rules", 7, 0, retrieval("知識検索：ルール", [DATASETS.rules], QUERY));
  add("llm_rules", 8, 0, llm("LLM：FAQ・発送日の確認", "answer-rules.md", "kr_rules"));
  add("answer_rules", 9, 0, answer("回答：FAQ・発送日の確認", "{{#llm_rules.text#}}"));
  link("group", "kr_rules", "answer_rules");
  chain("kr_rules", "llm_rules", "answer_rules", "save_route");

  add("kr_products", 7, 1, retrieval("知識検索：商品・ルール", [DATASETS.products, DATASETS.rules], QUERY));
  add("llm_products", 8, 1, llm("LLM：商品相談", "answer-products.md", "kr_products"));
  add("answer_products", 9, 1, answer("回答：商品相談", "{{#llm_products.text#}}"));
  link("group", "kr_products", "answer_products");
  chain("kr_products", "llm_products", "answer_products", "save_route");

  // 提案する：返品・入荷・アカウント・クレーム
  add("kr_offer", 7, 2, retrieval("知識検索：ルール（案内）", [DATASETS.rules], QUERY));
  add("llm_offer", 8, 2, llm("LLM：案内と、スタッフ対応の提案", "offer.md", "kr_offer"));
  add("answer_offer", 9, 2, answer("回答：案内と提案", "{{#llm_offer.text#}}"));
  link("group", "kr_offer", "offer");
  chain("kr_offer", "llm_offer", "answer_offer", "save_route");

  // その他（どのグループにも当たらないとき）
  add("llm_other", 8, 3, llm("LLM：その他", "other.md"));
  add("answer_other", 9, 3, answer("回答：その他", "{{#llm_other.text#}}"));
  link("group", "llm_other", "false");
  chain("llm_other", "answer_other", "save_route");

  // 上の4つの回答のあと：分類の結果で会話変数を更新する。新しい話題なので、前の内容・注文番号と調べた商品は消す
  add(
    "save_route",
    10,
    1.5,
    assigner("会話変数の更新（分類の結果）", [
      overwrite("stage", ["route", "next_stage"]),
      overwrite("handoff_category", ["route", "handoff_category"]),
      overwrite("last_category", ["route", "category"]),
      ...TOPIC.map(clear),
      ...PRODUCT.map(clear),
    ]),
  );
  link("save_route", "log");

  // 在庫を調べる
  add(
    "stock_params",
    7,
    4,
    extractor(
      "商品・色・サイズを取り出す",
      [
        { name: "product", description: "商品の品番か、ブランド名・商品名を含むお客様の言い方" },
        { name: "color", description: "色（お客様の言い方のまま）" },
        { name: "size", description: "サイズ（お客様の言い方のまま）" },
      ],
      prompt("stock-params.md"),
      6,
    ),
  );
  add(
    "stock_api",
    8,
    4,
    http("HTTP：在庫API", "get", "/api/stock", {
      params: [
        "product:{{#stock_params.product#}}",
        "color:{{#stock_params.color#}}",
        "size:{{#stock_params.size#}}",
      ].join("\n"),
    }),
  );
  add(
    "stock_result",
    9,
    4,
    codeNode(
      "在庫の結果を整理",
      "stock_result.js",
      { body: ["stock_api", "body"], status_code: ["stock_api", "status_code"] },
      ["status_code"],
    ),
  );
  add("llm_stock", 10, 4, llm("LLM：在庫の案内", "stock.md"));
  add("answer_stock", 11, 4, answer("回答：在庫の案内", "{{#llm_stock.text#}}"));
  add(
    "save_stock",
    12,
    4,
    assigner("会話変数の更新（在庫）", [
      overwrite("stage", ["stock_result", "next_stage"]),
      overwrite("handoff_category", ["stock_result", "handoff_category"]),
      overwrite("last_category", ["route", "category"]),
      ...TOPIC.map(clear),
      ...PRODUCT.map((name) => overwrite(name, ["stock_result", name])),
    ]),
  );
  link("group", "stock_params", "stock");
  chain("stock_params", "stock_api", "stock_result", "llm_stock", "answer_stock", "save_stock", "log");

  // すぐ聞き取る：注文の変更・配送トラブル・誤配送（とスタッフ対応の希望）。最初のメッセージからも取り出す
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

  // 聞き取り
  add(
    "extract",
    8,
    7,
    extractor(
      "聞き取り",
      [
        { name: "new_customer_name", description: "お客様の名前（名前の部分だけ）" },
        { name: "new_order_number", description: "注文番号（例：A-0001）" },
        { name: "new_details", description: "問い合わせの内容を1〜2文に要約したもの" },
        { name: "new_contact_method", description: "希望する連絡方法（メールか電話）" },
        { name: "new_contact_value", description: "メールアドレスか電話番号" },
        { name: "new_preferred_time", description: "電話がつながりやすい時間帯" },
        { name: "wants_stop", description: "問い合わせ自体をやめたいと言っているか", options: ["はい", "いいえ"] },
      ],
      prompt("extract.md"),
    ),
  );
  const collectInputs: Record<string, Selector> = {
    category: conversation("handoff_category"),
    conversation_id: ["sys", "conversation_id"],
  };
  for (const name of [...COLLECTED, ...PRODUCT]) collectInputs[name] = conversation(name);
  for (const name of COLLECTED) collectInputs[`new_${name}`] = ["extract", `new_${name}`];
  collectInputs.wants_stop = ["extract", "wants_stop"];
  add("collect", 9, 7, codeNode("聞き取った内容をまとめる", "collect.js", collectInputs));
  add("collect_status", 10, 7, ifElse("聞き取りの状況", ["collect", "status"], ["stopped", "complete"]));
  chain("extract", "collect", "collect_status");

  const saveCollected = [setText("stage", "collecting"), ...COLLECTED.map((name) => overwrite(name, ["collect", name]))];
  const resetAll = [clear("stage"), clear("handoff_category"), ...COLLECTED.map(clear), ...PRODUCT.map(clear)];

  // やめたい
  add("reset_stop", 11, 5.5, assigner("聞き取りを取りやめる", resetAll));
  add("answer_cancel", 12, 5.5, answer("回答：取りやめ", prompt("answer-cancel.md")));
  link("collect_status", "reset_stop", "stopped");
  chain("reset_stop", "answer_cancel", "log");

  // 足りない項目がある：条件を案内し、足りない項目だけ聞く
  add("save_collect", 11, 7, assigner("聞き取った内容を保存", saveCollected));
  add("kr_ask", 12, 7, retrieval("知識検索：ルール（聞き取り）", [DATASETS.rules], ["collect", "category_label"]));
  add("llm_ask", 13, 7, llm("LLM：足りない項目を聞く", "ask.md", "kr_ask"));
  add("answer_ask", 14, 7, answer("回答：足りない項目を聞く", "{{#llm_ask.text#}}"));
  link("collect_status", "save_collect", "false");
  chain("save_collect", "kr_ask", "llm_ask", "answer_ask", "log");

  // そろった：問い合わせを登録する
  add("register_api", 11, 8.5, http("HTTP：問い合わせ登録API", "post", "/api/inquiries", { body: "{{#collect.request_body#}}" }));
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
  add("register_ok", 13, 8.5, ifElse("登録できたか", ["register_result", "ok"], ["yes"]));
  link("collect_status", "register_api", "complete");
  chain("register_api", "register_result", "register_ok");

  add("reset_done", 14, 8.5, assigner("登録したので会話変数を戻す", resetAll));
  add("answer_summary", 15, 8.5, answer("回答：受付内容のまとめ", prompt("answer-summary.md")));
  add("log_handoff", 16, 8.5, http("HTTP：会話ログ（引き継ぎ）", "post", "/api/conversation-logs", { body: logBody("handed_off") }));
  link("register_ok", "reset_done", "yes");
  chain("reset_done", "answer_summary", "log_handoff");

  // 登録に失敗：聞き取った内容は残し、もう一度送れば登録できるようにする
  add("save_retry", 14, 10, assigner("聞き取った内容を保存（登録の失敗）", saveCollected));
  add("answer_register_error", 15, 10, answer("回答：登録の失敗", prompt("answer-register-error.md")));
  link("register_ok", "save_retry", "false");
  chain("save_retry", "answer_register_error", "log");

  // どの回答のあとも、会話ログAPIへ分類と結果を送る
  add("log", 16, 4, http("HTTP：会話ログ", "post", "/api/conversation-logs", { body: logBody("resolved") }));

  return { nodes, edges };
}

/** DSL全体（YAMLにする前のオブジェクト） */
export function buildDsl() {
  const { nodes, edges } = buildGraph();
  const typeOf = new Map(nodes.map((n) => [n.id, String(n.data.type)]));

  const graphNodes = nodes.map((n) => {
    const position = { x: 80 + n.col * 320, y: 80 + n.row * 170 };
    return {
      data: n.data,
      id: n.id,
      position,
      positionAbsolute: position,
      sourcePosition: "right",
      targetPosition: "left",
      type: "custom",
      width: 242,
      zIndex: 0,
    };
  });

  const graphEdges = edges.map((e) => ({
    data: {
      isInIteration: false,
      isInLoop: false,
      sourceType: typeOf.get(e.source),
      targetType: typeOf.get(e.target),
    },
    id: `${e.source}-${e.sourceHandle}-${e.target}-target`,
    source: e.source,
    sourceHandle: e.sourceHandle,
    target: e.target,
    targetHandle: "target",
    type: "custom",
    zIndex: 0,
  }));

  const icon = { icon: "🛒", icon_background: "#F0F2F5", icon_type: "emoji", use_icon_as_answer_icon: false };

  return {
    app: {
      description: "SAMPLE SELECT SHOP（架空のセレクトショップ）のお問い合わせに答えるチャットボット。ポートフォリオ用のデモ",
      ...icon,
      mode: "advanced-chat",
      name: APP_NAME,
    },
    dependencies: [],
    kind: "app",
    // 公開したチャット画面の設定。日本語の画面にする
    site: {
      chat_color_theme: null,
      chat_color_theme_inverted: false,
      copyright: null,
      custom_disclaimer: "",
      default_language: "ja-JP",
      description: null,
      ...icon,
      input_placeholder: null,
      privacy_policy: null,
      show_workflow_steps: false,
      title: APP_NAME,
    },
    version: "0.7.0",
    workflow: {
      conversation_variables: CONVERSATION_VARIABLES.map(([name, description]) => ({
        description,
        id: stableId(`conversation:${name}`),
        name,
        selector: conversation(name),
        value: "",
        value_type: "string",
      })),
      environment_variables: [
        {
          description: "APIのURL（末尾の/なし）",
          id: stableId("env:API_BASE_URL"),
          name: "API_BASE_URL",
          selector: ["env", "API_BASE_URL"],
          value: API_BASE_URL,
          value_type: "string",
        },
        {
          // 値はリポジトリに入れない。読み込むたびに、Difyの画面で入れる（DSLの読み込みで空に戻るため）
          description: "APIの共有シークレット（Bearer）",
          id: stableId("env:API_SECRET"),
          name: "API_SECRET",
          selector: ["env", "API_SECRET"],
          value: "",
          value_type: "secret",
        },
      ],
      features: {
        // ファイルの添付は使わない。中身はDifyで作った空のチャットフローの書き出しと同じ
        file_upload: {
          allowed_file_extensions: [".JPG", ".JPEG", ".PNG", ".GIF", ".WEBP", ".SVG"],
          allowed_file_types: ["image"],
          allowed_file_upload_methods: ["local_file", "remote_url"],
          enabled: false,
          fileUploadConfig: {
            attachment_image_file_size_limit: 2,
            audio_file_size_limit: 50,
            batch_count_limit: 5,
            file_size_limit: 15,
            file_upload_limit: 50,
            image_file_batch_limit: 10,
            image_file_size_limit: 10,
            knowledge_file_size_limit: 15,
            single_chunk_attachment_limit: 10,
            skill_file_size_limit: 50,
            video_file_size_limit: 100,
            workflow_file_upload_limit: 10,
          },
          image: { enabled: false, number_limits: 3, transfer_methods: ["local_file", "remote_url"] },
          number_limits: 3,
        },
        opening_statement:
          "SAMPLE SELECT SHOPのチャットサポートです。送料・返品・サイズのご相談・在庫の確認など、お気軽にお問い合わせください。\n" +
          "※ポートフォリオ用のデモです。お名前や連絡先は、ダミー（例：山田花子、hanako@example.com）でご入力ください。",
        retriever_resource: { enabled: false },
        sensitive_word_avoidance: { enabled: false },
        speech_to_text: { enabled: false },
        suggested_questions: [
          "送料はいくらですか？",
          "PF-001の黒のMサイズ、在庫はありますか？",
          "Mサイズを注文したのにLサイズが届きました",
        ],
        suggested_questions_after_answer: { enabled: false },
        text_to_speech: { enabled: false, language: "", voice: "" },
      },
      graph: { edges: graphEdges, nodes: graphNodes, viewport: { x: 0, y: 0, zoom: 0.5 } },
      rag_pipeline_variables: [],
    },
  };
}

/** dify/inquiry-bot.ymlの中身 */
export function renderDsl(): string {
  const header = [
    "# SAMPLE SELECT SHOPチャットサポート（Difyのチャットフロー）",
    "# scripts/build-dify-dsl.tsで生成するファイル。直接編集せず、dify/prompts/・dify/code/・dify/dsl.tsを直して作り直す",
    "",
  ].join("\n");
  const doc = new Document(buildDsl(), { aliasDuplicateObjects: false, version: "1.1" });
  // 文字列や数だけの配列（["sys", "query"]など）は1行で書き、ファイルを読みやすくする
  visit(doc, {
    Seq(_, node) {
      if (node.items.every(isScalar)) node.flow = true;
    },
  });
  return header + doc.toString({ lineWidth: 0, blockQuote: "literal" });
}
