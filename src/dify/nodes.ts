import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { codeNodeSource, loadCodeNode } from "@/dify/code-node";

// ノードの形は、Difyのソースコード（web/app/components/workflow/nodes/*/default.tsとgraphon）に合わせている

const PROMPTS_DIR = join(import.meta.dirname, "../../dify/prompts");

const GEMINI = "langgenius/gemini/google";
const gemini = (name: string) => ({
  provider: GEMINI,
  name,
  mode: "chat",
  completion_params: { thinking_level: "Minimal" },
});
// 無料枠の回数（1分15回・1日500回）はモデルごとに別なので、2つに分ける
const CLASSIFY_MODEL = gemini("gemini-3.1-flash-lite"); // 分類と抽出
const ANSWER_MODEL = gemini("gemini-3.5-flash-lite"); // 回答

export type Selector = string[];

/** DSLを作り直しても差分が出ないように、同じ名前からは同じIDを作る */
export function stableId(name: string): string {
  const h = createHash("sha256")
    .update(`dify-ec-support:${name}`)
    .digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function prompt(fileName: string): string {
  const read = (name: string) =>
    readFileSync(join(PROMPTS_DIR, name), "utf8").trim();
  return read(fileName).replace("{{> tone}}", read("_tone.md"));
}

export const conversation = (name: string): Selector => ["conversation", name];
export const QUERY: Selector = ["sys", "query"];

function memory(size: number) {
  return {
    query_prompt_template: "{{#sys.query#}}\n\n{{#sys.files#}}",
    role_prefix: { assistant: "", user: "" },
    window: { enabled: true, size },
  };
}

/** コードと宣言がずれないよう、出力の名前は、main()を空の入力で実行して取り出す */
export function codeNode(
  title: string,
  fileName: string,
  inputs: Record<string, Selector>,
  numberInputs: string[] = [],
) {
  const outputs = Object.keys(loadCodeNode(fileName)({}));
  return {
    type: "code",
    title,
    desc: "",
    code_language: "javascript",
    code: codeNodeSource(fileName),
    variables: Object.entries(inputs).map(([variable, selector]) => ({
      variable,
      value_selector: selector,
      value_type: numberInputs.includes(variable) ? "number" : "string",
    })),
    outputs: Object.fromEntries(
      outputs.map((name) => [name, { type: "string", children: null }]),
    ),
  };
}

/** casesは、比べる値の配列。分岐の線の名前を値と変えたいときは、[線の名前, 値]にする */
export function ifElse(
  title: string,
  selector: Selector,
  cases: (string | [string, string])[],
) {
  return {
    type: "if-else",
    title,
    desc: "",
    cases: cases.map((c) => {
      const [caseId, value] = typeof c === "string" ? [c, c] : c;
      return {
        case_id: caseId,
        id: caseId,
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
      };
    }),
  };
}

/** 知識検索の結果があれば「found」、空なら「false」（ELSE）の線へ進む。資料が空のまま渡すと、LLMが答えを作ってしまう */
export function ifFound(title: string, retrievalNode: string) {
  return {
    type: "if-else",
    title,
    desc: "",
    cases: [
      {
        case_id: "found",
        id: "found",
        logical_operator: "and",
        conditions: [
          {
            id: stableId(`${title}:found`),
            varType: "array[object]",
            variable_selector: [retrievalNode, "result"],
            comparison_operator: "not empty",
            value: "",
          },
        ],
      },
    ],
  };
}

// Geminiは混雑で失敗することがある
const RETRY = { retry_enabled: true, max_retries: 3, retry_interval: 2000 };

type Field = { name: string; description: string; options?: string[] };

/**
 * 分類と抽出をするLLM。Difyの質問分類器・パラメーター抽出のノードは、失敗したときに再試行できないので使わない。
 * やり直しても失敗したら、「失敗」の線（fail-branch）へ進む
 */
export function judge(
  title: string,
  promptFile: string,
  fields: Field[],
  memorySize?: number,
) {
  const system = {
    id: stableId(`${title}:system`),
    role: "system",
    text: prompt(promptFile),
  };
  // 会話の履歴を使うときは、今回のメッセージは履歴の設定（query_prompt_template）から入る
  const user = {
    id: stableId(`${title}:user`),
    role: "user",
    text: "{{#sys.query#}}",
  };
  return {
    type: "llm",
    title,
    desc: "",
    model: CLASSIFY_MODEL,
    prompt_template: memorySize ? [system] : [system, user],
    context: { enabled: false, variable_selector: [] },
    ...(memorySize ? { memory: memory(memorySize) } : {}),
    vision: { enabled: false },
    structured_output_enabled: true,
    structured_output: {
      schema: {
        type: "object",
        properties: Object.fromEntries(
          fields.map((f) => [
            f.name,
            {
              type: "string",
              description: f.description,
              ...(f.options ? { enum: f.options } : {}),
            },
          ]),
        ),
        // どの項目も必ず返させる（わからない項目は空文字）。項目がないと、次のノードで参照できないため
        required: fields.map((f) => f.name),
        additionalProperties: false,
      },
    },
    retry_config: RETRY,
    error_strategy: "fail-branch",
  };
}

export const field = (node: string, name: string): Selector => [
  node,
  "structured_output",
  name,
];

export function retrieval(
  title: string,
  datasetIds: string[],
  query: Selector,
) {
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

/** 回答を書くLLM。やり直しても失敗したら（無料枠の上限など）、混み合っている旨の定型文を返す */
export function llm(title: string, promptFile: string, contextNode?: string) {
  return {
    type: "llm",
    title,
    desc: "",
    model: ANSWER_MODEL,
    prompt_template: [
      {
        id: stableId(`${title}:system`),
        role: "system",
        text: prompt(promptFile),
      },
    ],
    context: contextNode
      ? { enabled: true, variable_selector: [contextNode, "result"] }
      : { enabled: false, variable_selector: [] },
    memory: memory(10),
    vision: { enabled: false },
    retry_config: RETRY,
    error_strategy: "default-value",
    default_value: [
      { key: "text", type: "string", value: prompt("answer-busy.md") },
    ],
  };
}

export function answer(title: string, text: string) {
  return { type: "answer", title, desc: "", answer: text, variables: [] };
}

export const overwrite = (name: string, from: Selector) => ({
  variable_selector: conversation(name),
  input_type: "variable",
  operation: "over-write",
  value: from,
});
export const setText = (name: string, value: string) => ({
  variable_selector: conversation(name),
  input_type: "constant",
  operation: "set",
  value,
});
export const clear = (name: string) => ({
  variable_selector: conversation(name),
  input_type: "variable",
  operation: "clear",
  value: [],
});

export function assigner(title: string, items: object[]) {
  return { type: "assigner", title, desc: "", version: "2", items };
}

/** 失敗しても、本文が空・ステータス0の値で次へ進み、コードノードで判断する */
export function http(
  title: string,
  method: "get" | "post",
  path: string,
  opts: { params?: string; body?: string },
) {
  return {
    type: "http-request",
    title,
    desc: "",
    method,
    url: `{{#env.API_BASE_URL#}}${path}`,
    authorization: {
      type: "api-key",
      config: { type: "bearer", api_key: "{{#env.API_SECRET#}}", header: "" },
    },
    headers: "",
    params: opts.params ?? "",
    body: opts.body
      ? {
          type: "json",
          data: [
            {
              id: stableId(`${title}:body`),
              key: "",
              type: "text",
              value: opts.body,
            },
          ],
        }
      : { type: "none", data: [] },
    ssl_verify: true,
    timeout: {
      max_connect_timeout: 0,
      max_read_timeout: 0,
      max_write_timeout: 0,
    },
    variables: [],
    retry_config: {
      // POSTは、二重に登録しないように再試行しない
      retry_enabled: method === "get",
      max_retries: 2,
      retry_interval: 500,
    },
    error_strategy: "default-value",
    default_value: [
      { key: "body", type: "string", value: "" },
      { key: "status_code", type: "number", value: 0 },
      { key: "headers", type: "object", value: "{}" },
    ],
  };
}
