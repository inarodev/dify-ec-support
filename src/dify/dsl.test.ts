import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { loadCodeNode } from "@/dify/code-node";
import { buildDsl, renderDsl } from "@/dify/dsl";
import { CLASSIFY_CLASSES, CONVERSATION_VARIABLES } from "@/dify/graph";

type Schema = {
  properties: Record<string, { enum?: string[] }>;
  required: string[];
};
type AssignItem = {
  variable_selector: string[];
  input_type: string;
  operation: string;
  value: string | string[];
};
type NodeData = {
  type: string;
  title: string;
  structured_output_enabled?: boolean;
  structured_output?: { schema: Schema };
  prompt_template?: { text: string }[];
  model?: { name: string };
  context?: { enabled: boolean; variable_selector: string[] };
  retry_config?: unknown;
  error_strategy?: string;
  outputs?: Record<string, unknown>;
  variables?: { value_selector: string[] }[];
  cases?: {
    case_id: string;
    conditions: {
      variable_selector: string[];
      comparison_operator: string;
      value: string;
    }[];
  }[];
  items?: AssignItem[];
  query_variable_selector?: string[];
  dataset_ids?: string[];
  answer?: string;
};
type Node = { id: string; data: NodeData };

const dsl = buildDsl();
// dataの中身はノードの種類ごとに違うので、asで、テストで見る項目だけの型にする
const nodes = dsl.workflow.graph.nodes as unknown as Node[];
const { edges } = dsl.workflow.graph;

function nodeOf(id: string): Node {
  const node = nodes.find((n) => n.id === id);
  assert.ok(node, `${id}がない`);
  return node;
}

function schemaOf(node: Node): Schema {
  const schema = node.data.structured_output?.schema;
  assert.ok(schema, `${node.id}に答えの形がない`);
  return schema;
}

const isJudge = ({ data }: Node) =>
  data.type === "llm" && data.structured_output_enabled === true;
const judges = nodes.filter(isJudge);
const answerLlms = nodes.filter((n) => n.data.type === "llm" && !isJudge(n));

/** Difyの各ノードが出す変数 */
function outputsOf(node: Node): string[] {
  switch (node.data.type) {
    case "llm":
      return isJudge(node) ? ["text", "structured_output"] : ["text"];
    case "knowledge-retrieval":
      return ["result"];
    case "code":
      return Object.keys(node.data.outputs ?? {});
    case "http-request":
      return ["body", "status_code", "headers", "files"];
    default:
      return [];
  }
}

function assignedSelectors(item: AssignItem): string[][] {
  const isReference =
    item.input_type === "variable" && item.operation !== "clear";
  return isReference && Array.isArray(item.value)
    ? [item.variable_selector, item.value]
    : [item.variable_selector];
}

/** ノードが参照している変数（[ノードID, 変数名]） */
function referencesOf({ data }: Node): string[][] {
  const text = JSON.stringify(data);
  const embedded = [...text.matchAll(/\{\{#([^#]+)#\}\}/g)].map((match) =>
    match[1].split("."),
  );
  const isCode = data.type === "code";
  return [
    ...embedded,
    ...(isCode ? (data.variables ?? []).map((v) => v.value_selector) : []),
    ...(data.cases ?? []).flatMap((c) =>
      c.conditions.map((condition) => condition.variable_selector),
    ),
    ...(data.items ?? []).flatMap(assignedSelectors),
    ...(data.query_variable_selector ? [data.query_variable_selector] : []),
    ...(data.context?.enabled ? [data.context.variable_selector] : []),
  ];
}

/** そのノードに来るどの道でも、必ず先に通るノード。グラフに輪がない前提 */
function dominators(): Map<string, Set<string>> {
  const dom = new Map<string, Set<string>>();
  const visit = (id: string): Set<string> => {
    const known = dom.get(id);
    if (known) return known;
    const [first, ...rest] = edges
      .filter((e) => e.target === id)
      .map((e) => visit(e.source));
    const common = [...(first ?? [])].filter((x) =>
      rest.every((s) => s.has(x)),
    );
    const result = new Set([...common, id]);
    dom.set(id, result);
    return result;
  };
  nodes.forEach((n) => visit(n.id));
  return dom;
}

describe("DSL（dify/inquiry-bot.yml）", () => {
  it("ファイルが最新（npm run build:difyで作り直してある）", () => {
    const file = readFileSync(
      join(import.meta.dirname, "../../dify/inquiry-bot.yml"),
      "utf8",
    );
    assert.equal(file, renderDsl());
  });

  it("線は、あるノード同士をつないでいる", () => {
    for (const e of edges) {
      assert.ok(nodeOf(e.source));
      assert.ok(nodeOf(e.target));
    }
    assert.equal(
      new Set(edges.map((e) => `${e.source}-${e.sourceHandle}-${e.target}`))
        .size,
      edges.length,
    );
  });

  it("開始以外のノードには入ってくる線があり、最後の回答と会話ログ以外には出ていく線がある", () => {
    for (const n of nodes) {
      if (n.id !== "start")
        assert.ok(
          edges.some((e) => e.target === n.id),
          `${n.id}に入る線がない`,
        );
      if (!["log", "log_handoff", "answer_busy"].includes(n.id))
        assert.ok(
          edges.some((e) => e.source === n.id),
          `${n.id}から出る線がない`,
        );
    }
  });

  it("IF/ELSEの条件・ELSEと、分類・抽出のLLMの成功・失敗から、すべて線が出ている", () => {
    for (const n of nodes) {
      const handles = new Set(
        edges.filter((e) => e.source === n.id).map((e) => e.sourceHandle),
      );
      if (isJudge(n))
        assert.deepEqual([...handles].sort(), ["fail-branch", "source"], n.id);
      if (n.data.type === "if-else") {
        for (const c of n.data.cases ?? [])
          assert.ok(handles.has(c.case_id), `${n.id}の${c.case_id}`);
        assert.ok(handles.has("false"), `${n.id}のELSE`);
      }
    }
  });

  it("参照している変数があり、参照先のノードはどの道でも先に通る", () => {
    const dom = dominators();
    const conversationNames = CONVERSATION_VARIABLES.map(([name]) => name);
    for (const n of nodes) {
      for (const [head, name, key] of referencesOf(n)) {
        const where = `${n.id}が参照する${head}.${name}${key ? `.${key}` : ""}`;
        const names: Record<string, string[]> = {
          sys: ["query", "files", "conversation_id"],
          env: ["API_BASE_URL", "API_SECRET"],
          conversation: conversationNames,
        };
        if (head in names) {
          assert.ok(names[head].includes(name), where);
        } else if (head === "context") {
          assert.ok(n.data.context?.enabled, where);
        } else {
          const target = nodeOf(head);
          assert.ok(outputsOf(target).includes(name), `${where}：出力がない`);
          if (name === "structured_output") {
            assert.ok(
              key in schemaOf(target).properties,
              `${where}：項目がない`,
            );
          }
          assert.ok(dom.get(n.id)?.has(head), `${where}：先に通らない道がある`);
        }
      }
    }
  });

  it("分類のLLMが選べる名前は、route.jsで分類のコードに変わる", () => {
    assert.deepEqual(
      schemaOf(nodeOf("classify")).properties.category.enum,
      CLASSIFY_CLASSES.map((c) => c.name),
    );
    const route = loadCodeNode("route.js");
    for (const c of CLASSIFY_CLASSES) {
      const out = route({ class_name: c.name, last_category: "stock" });
      assert.equal(out.category, c.id === "staff" ? "stock" : c.id, c.name);
    }
  });

  it("分類のプロンプト（classify.md）は、選べる名前をすべて説明し、例の答えも選べる名前にしている", () => {
    const names = CLASSIFY_CLASSES.map((c) => c.name);
    const text = nodeOf("classify").data.prompt_template?.[0].text ?? "";
    // 「- 名前：説明」の行。例の行（- 「…」→ 名前）は「で始まるので当たらない
    const described = [...text.matchAll(/^- ([^：「\n]+)：/gm)].map(
      (m) => m[1],
    );
    assert.deepEqual(described.sort(), [...names].sort());
    for (const m of text.matchAll(/→\s*(.+)$/gm))
      assert.ok(names.includes(m[1].trim()), `例の答え「${m[1]}」`);
  });

  it("判定で分けるIF/ELSEは、選べる名前をすべて扱い、残りの1つ（ELSE）で今の流れを続ける", () => {
    const check = (
      judgeId: string,
      branchId: string,
      elseValue: string,
      elseTarget: string,
    ) => {
      const options = schemaOf(nodeOf(judgeId)).properties.choice.enum ?? [];
      const cases = nodeOf(branchId).data.cases ?? [];
      const values = cases.map((c) => c.conditions[0].value);
      assert.deepEqual(
        [...values, elseValue].sort(),
        [...options].sort(),
        branchId,
      );
      assert.ok(
        edges.some(
          (e) =>
            e.source === branchId &&
            e.sourceHandle === "false" &&
            e.target === elseTarget,
        ),
      );
    };
    check("collect_check", "collect_branch", "聞き取りへの返事", "extract");
    check("decide", "decide_branch", "別の質問", "classify");
  });

  it("分類と抽出のLLMは、項目をすべて必ず返す（次のノードで参照するため）", () => {
    for (const n of judges) {
      const schema = schemaOf(n);
      assert.deepEqual(schema.required, Object.keys(schema.properties), n.id);
    }
  });

  it("新しい話題に移るときは、前の注文番号を消し、名前と連絡先は残す", () => {
    for (const id of ["save_route", "save_stock", "start_collect"]) {
      const items = nodeOf(id).data.items ?? [];
      const cleared = items
        .filter((i) => i.operation === "clear")
        .map((i) => i.variable_selector[1]);
      assert.ok(cleared.includes("order_number"), id);
      assert.ok(
        !cleared.includes("customer_name") &&
          !cleared.includes("contact_value"),
        id,
      );
    }
  });

  it("提案のあとの聞き取りで内容を聞き直さないよう、回答のあとは今回の質問を内容にする", () => {
    for (const id of ["save_route", "save_stock"]) {
      const items = nodeOf(id).data.items ?? [];
      const details = items.find((i) => i.variable_selector[1] === "details");
      assert.equal(details?.operation, "over-write", id);
      assert.deepEqual(details?.value, ["sys", "query"], id);
    }
    // すぐ聞き取るときは、抽出のLLMが今回のメッセージから内容を取り出すので消しておく
    const start = nodeOf("start_collect").data.items ?? [];
    assert.equal(
      start.find((i) => i.variable_selector[1] === "details")?.operation,
      "clear",
    );
  });

  it("シークレットの値は入っていない", () => {
    const secret = dsl.workflow.environment_variables.find(
      (v) => v.name === "API_SECRET",
    );
    assert.equal(secret?.value_type, "secret");
    assert.equal(secret?.value, "");
  });

  it("LLMは、失敗したら再試行し、それでもだめなら混み合っている旨を返す", () => {
    const retry = { retry_enabled: true, max_retries: 3, retry_interval: 2000 };
    for (const n of nodes.filter((x) => x.data.type === "llm"))
      assert.deepEqual(n.data.retry_config, retry, n.id);
    // 回答のLLM：定型文を答えにする
    for (const n of answerLlms)
      assert.equal(n.data.error_strategy, "default-value", n.id);
    // 分類と抽出のLLM：失敗の線から、混み合っている旨の回答へ進む
    for (const n of judges) {
      assert.equal(n.data.error_strategy, "fail-branch", n.id);
      assert.ok(
        edges.some(
          (e) =>
            e.source === n.id &&
            e.sourceHandle === "fail-branch" &&
            e.target === "answer_busy",
        ),
      );
    }
  });

  it("資料が空なら、LLMに答えさせず、金額や日数のない定型文を返す", () => {
    const dom = dominators();
    const checks: [llm: string, check: string, fallback: string][] = [
      ["llm_rules", "found_rules", "answer_no_docs"],
      ["llm_products", "found_products", "answer_no_docs"],
      ["llm_offer", "found_offer", "offer_no_docs"],
    ];
    for (const [llmId, checkId, fallbackId] of checks) {
      const conditions = (nodeOf(checkId).data.cases ?? []).flatMap(
        (c) => c.conditions,
      );
      assert.equal(conditions.length, 1, checkId);
      const [condition] = conditions;
      assert.equal(condition.comparison_operator, "not empty", checkId);
      // 2つのナレッジをまとめて検索すると、片方だけが無効なときに気づけない
      const retrieval = nodeOf(condition.variable_selector[0]);
      assert.equal(retrieval.data.dataset_ids?.length, 1, checkId);

      assert.ok(dom.get(llmId)?.has(checkId), `${llmId}の前に確かめる`);
      const next = edges.find(
        (e) => e.source === checkId && e.sourceHandle === "false",
      );
      assert.equal(next?.target, fallbackId, checkId);
      const text = nodeOf(fallbackId).data.answer ?? "";
      assert.match(text, /確認できず/, fallbackId);
      assert.doesNotMatch(text, /\d|\{\{#/, fallbackId);
    }
  });

  it("質問分類器とパラメーター抽出のノードは使わない（再試行できないため）", () => {
    const types = new Set(nodes.map((n) => n.data.type));
    assert.ok(
      !types.has("question-classifier") && !types.has("parameter-extractor"),
    );
    assert.deepEqual(judges.map((n) => n.id).sort(), [
      "classify",
      "collect_check",
      "decide",
      "extract",
      "stock_params",
    ]);
  });

  it("無料枠のあるモデルだけを使い、分類・抽出と回答でモデルを分ける", () => {
    const modelsOf = (list: Node[]) => [
      ...new Set(list.map((x) => x.data.model?.name)),
    ];
    assert.deepEqual(modelsOf(judges), ["gemini-3.1-flash-lite"]);
    assert.deepEqual(modelsOf(answerLlms), ["gemini-3.5-flash-lite"]);
  });
});
