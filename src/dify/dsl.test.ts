// DSL（dify/inquiry-bot.yml）を、Difyに読み込む前に確かめるテスト
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { CATEGORIES } from "@/lib/categories";
import { loadCodeNode } from "@/dify/code-node";
import {
  buildDsl,
  CLASSIFY_CLASSES,
  CONVERSATION_VARIABLES,
  renderDsl,
} from "@/dify/dsl";

type Node = {
  id: string;
  data: Record<string, unknown> & { type: string; title: string };
};
type Edge = { source: string; sourceHandle: string; target: string };

const dsl = buildDsl();
// dataの中身はノードの種類ごとに違うので、テストではゆるい型で扱う
const nodes = dsl.workflow.graph.nodes as unknown as Node[];
const edges = dsl.workflow.graph.edges as unknown as Edge[];
const byId = new Map(nodes.map((n) => [n.id, n]));

type Schema = {
  properties: Record<string, { enum?: string[] }>;
  required: string[];
};
/** 分類と抽出のLLM（決めた形のJSONで答える）の、答えの形 */
const schemaOf = (node: Node) =>
  (node.data.structured_output as { schema: Schema } | undefined)?.schema;
const isJudge = (node: Node) =>
  node.data.type === "llm" && node.data.structured_output_enabled === true;
const judges = nodes.filter(isJudge);
const answerLlms = nodes.filter((n) => n.data.type === "llm" && !isJudge(n));

/** ノードの出力の名前（Difyの各ノードが出す変数） */
function outputsOf(node: Node): string[] {
  const d = node.data;
  switch (d.type) {
    case "llm":
      return isJudge(node) ? ["text", "structured_output"] : ["text"];
    case "knowledge-retrieval":
      return ["result"];
    case "code":
      return Object.keys(d.outputs as object);
    case "http-request":
      return ["body", "status_code", "headers", "files"];
    default:
      return [];
  }
}

/** ノードが参照している変数（[ノードID, 変数名]） */
function referencesOf(node: Node): string[][] {
  const refs: string[][] = [];
  const text = JSON.stringify(node.data);
  for (const m of text.matchAll(/\{\{#([^#]+)#\}\}/g))
    refs.push(m[1]!.split("."));
  const d = node.data;
  const selectors: unknown[] = [];
  if (d.type === "code")
    selectors.push(
      ...(d.variables as { value_selector: string[] }[]).map(
        (v) => v.value_selector,
      ),
    );
  if (d.type === "if-else")
    for (const c of d.cases as {
      conditions: { variable_selector: string[] }[];
    }[])
      selectors.push(...c.conditions.map((x) => x.variable_selector));
  if (d.type === "assigner")
    for (const item of d.items as {
      variable_selector: string[];
      input_type: string;
      operation: string;
      value: unknown;
    }[]) {
      selectors.push(item.variable_selector);
      if (item.input_type === "variable" && item.operation !== "clear")
        selectors.push(item.value);
    }
  if (d.type === "knowledge-retrieval")
    selectors.push(d.query_variable_selector);
  if (d.type === "llm" && (d.context as { enabled: boolean }).enabled)
    selectors.push(
      (d.context as { variable_selector: string[] }).variable_selector,
    );
  return [...refs, ...(selectors as string[][])];
}

/** そのノードに来るどの道でも、必ず先に通るノード（支配ノード）。グラフに輪がない前提 */
function dominators(): Map<string, Set<string>> {
  const preds = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const e of edges) preds.get(e.target)!.push(e.source);
  const dom = new Map<string, Set<string>>();
  const visit = (id: string): Set<string> => {
    const known = dom.get(id);
    if (known) return known;
    // 入ってくるすべての線の元ノードに共通する支配ノード＋自分
    const sets = preds.get(id)!.map(visit);
    const common =
      sets.length === 0
        ? []
        : [...sets[0]!].filter((x) => sets.every((s) => s.has(x)));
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
      assert.ok(byId.has(e.source), `${e.source}がない`);
      assert.ok(byId.has(e.target), `${e.target}がない`);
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
        for (const c of n.data.cases as { case_id: string }[])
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
        if (head === "sys")
          assert.ok(
            ["query", "files", "conversation_id"].includes(name!),
            where,
          );
        else if (head === "env")
          assert.ok(["API_BASE_URL", "API_SECRET"].includes(name!), where);
        else if (head === "conversation")
          assert.ok(conversationNames.includes(name!), where);
        else if (head === "context")
          assert.ok(
            (n.data.context as { enabled: boolean } | undefined)?.enabled,
            where,
          );
        else {
          const target = byId.get(head!);
          assert.ok(target, `${where}：ノードがない`);
          assert.ok(outputsOf(target).includes(name!), `${where}：出力がない`);
          if (name === "structured_output")
            assert.ok(
              schemaOf(target)!.properties[key!],
              `${where}：項目がない`,
            );
          assert.ok(
            dom.get(n.id)!.has(head!),
            `${where}：先に通らない道がある`,
          );
        }
      }
    }
  });

  it("分類のLLMが選べる名前は、route.jsで分類のコードに変わる", () => {
    assert.deepEqual(
      schemaOf(byId.get("classify")!)!.properties.category!.enum,
      CLASSIFY_CLASSES.map((c) => c.name),
    );
    const route = loadCodeNode("route.js");
    for (const c of CLASSIFY_CLASSES) {
      const out = route({ class_name: c.name, last_category: "stock" });
      assert.equal(out.category, c.id === "staff" ? "stock" : c.id, c.name);
    }
  });

  it("分類のLLMが選べる分類は、アプリの分類（src/lib/categories.ts）に「スタッフ対応の希望」を足したもの", () => {
    // コード→名前のオブジェクトにして比べる（オブジェクトの比較はキーの順番を見ないため）
    const classes = Object.fromEntries(
      CLASSIFY_CLASSES.filter((c) => c.id !== "staff").map((c) => [
        c.id,
        c.name,
      ]),
    );
    const app = Object.fromEntries(
      Object.entries(CATEGORIES).map(([code, c]) => [code, c.label]),
    );
    assert.deepEqual(classes, app);
  });

  it("分類のプロンプト（classify.md）は、選べる名前をすべて説明し、例の答えも選べる名前にしている", () => {
    const names = CLASSIFY_CLASSES.map((c) => c.name);
    // DSLに入ったプロンプトの文で確かめる（Difyで実際に使う文のため）
    const text = (
      byId.get("classify")!.data.prompt_template as { text: string }[]
    )[0]!.text;
    // 「- 名前：説明」の行。例の行（- 「…」→ 名前）は「で始まるので当たらない
    const described = [...text.matchAll(/^- ([^：「\n]+)：/gm)].map(
      (m) => m[1]!,
    );
    assert.deepEqual(described.sort(), [...names].sort());
    for (const m of text.matchAll(/→\s*(.+)$/gm))
      assert.ok(names.includes(m[1]!.trim()), `例の答え「${m[1]}」`);
  });

  it("判定で分けるIF/ELSEは、選べる名前をすべて扱い、残りの1つ（ELSE）で今の流れを続ける", () => {
    const check = (
      judgeId: string,
      branchId: string,
      elseValue: string,
      elseTarget: string,
    ) => {
      const options = schemaOf(byId.get(judgeId)!)!.properties.choice!.enum!;
      const cases = byId.get(branchId)!.data.cases as {
        conditions: { value: string }[];
      }[];
      const values = cases.map((c) => c.conditions[0]!.value);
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
      const schema = schemaOf(n)!;
      assert.deepEqual(schema.required, Object.keys(schema.properties), n.id);
    }
  });

  it("新しい話題に移るときは、前の注文番号を消し、名前と連絡先は残す", () => {
    for (const id of ["save_route", "save_stock", "start_collect"]) {
      const items = byId.get(id)!.data.items as {
        variable_selector: string[];
        operation: string;
      }[];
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
      const items = byId.get(id)!.data.items as {
        variable_selector: string[];
        operation: string;
        value: unknown;
      }[];
      const details = items.find((i) => i.variable_selector[1] === "details");
      assert.equal(details?.operation, "over-write", id);
      assert.deepEqual(details?.value, ["sys", "query"], id);
    }
    // すぐ聞き取るときは、抽出のLLMが今回のメッセージから内容を取り出すので消しておく
    const start = byId.get("start_collect")!.data.items as {
      variable_selector: string[];
      operation: string;
    }[];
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
      ...new Set(list.map((x) => (x.data.model as { name: string }).name)),
    ];
    assert.deepEqual(modelsOf(judges), ["gemini-3.1-flash-lite"]);
    assert.deepEqual(modelsOf(answerLlms), ["gemini-3.5-flash-lite"]);
  });
});
