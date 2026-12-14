// DSL（dify/inquiry-bot.yml）を、Difyに読み込む前に確かめるテスト
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { loadCodeNode } from "./code/source.ts";
import { buildDsl, CLASSIFY_CLASSES, CONVERSATION_VARIABLES, renderDsl } from "./dsl.ts";

type Node = { id: string; data: Record<string, unknown> & { type: string; title: string } };
type Edge = { source: string; sourceHandle: string; target: string };

const dsl = buildDsl();
// dataの中身はノードの種類ごとに違うので、テストではゆるい型で扱う
const nodes = dsl.workflow.graph.nodes as unknown as Node[];
const edges = dsl.workflow.graph.edges as unknown as Edge[];
const byId = new Map(nodes.map((n) => [n.id, n]));

/** ノードの出力の名前（Difyの各ノードが出す変数） */
function outputsOf(node: Node): string[] {
  const d = node.data;
  switch (d.type) {
    case "llm":
      return ["text"];
    case "question-classifier":
      return ["class_name", "class_label"];
    case "parameter-extractor":
      return [...(d.parameters as { name: string }[]).map((p) => p.name), "__is_success", "__reason"];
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
  for (const m of text.matchAll(/\{\{#([^#]+)#\}\}/g)) refs.push(m[1]!.split("."));
  const d = node.data;
  const selectors: unknown[] = [];
  if (d.type === "code") selectors.push(...(d.variables as { value_selector: string[] }[]).map((v) => v.value_selector));
  if (d.type === "if-else")
    for (const c of d.cases as { conditions: { variable_selector: string[] }[] }[])
      selectors.push(...c.conditions.map((x) => x.variable_selector));
  if (d.type === "assigner")
    for (const item of d.items as { variable_selector: string[]; input_type: string; operation: string; value: unknown }[]) {
      selectors.push(item.variable_selector);
      if (item.input_type === "variable" && item.operation !== "clear") selectors.push(item.value);
    }
  if (d.type === "knowledge-retrieval" || d.type === "question-classifier") selectors.push(d.query_variable_selector);
  if (d.type === "parameter-extractor") selectors.push(d.query);
  if (d.type === "llm" && (d.context as { enabled: boolean }).enabled)
    selectors.push((d.context as { variable_selector: string[] }).variable_selector);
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
    const common = sets.length === 0 ? [] : [...sets[0]!].filter((x) => sets.every((s) => s.has(x)));
    const result = new Set([...common, id]);
    dom.set(id, result);
    return result;
  };
  nodes.forEach((n) => visit(n.id));
  return dom;
}

describe("DSL（dify/inquiry-bot.yml）", () => {
  it("ファイルが最新（npm run build:difyで作り直してある）", () => {
    const file = readFileSync(join(import.meta.dirname, "inquiry-bot.yml"), "utf8");
    assert.equal(file, renderDsl());
  });

  it("線は、あるノード同士をつないでいる", () => {
    for (const e of edges) {
      assert.ok(byId.has(e.source), `${e.source}がない`);
      assert.ok(byId.has(e.target), `${e.target}がない`);
    }
    assert.equal(new Set(edges.map((e) => `${e.source}-${e.sourceHandle}-${e.target}`)).size, edges.length);
  });

  it("開始以外のノードには入ってくる線があり、会話ログ以外には出ていく線がある", () => {
    for (const n of nodes) {
      if (n.id !== "start") assert.ok(edges.some((e) => e.target === n.id), `${n.id}に入る線がない`);
      if (!["log", "log_handoff"].includes(n.id)) assert.ok(edges.some((e) => e.source === n.id), `${n.id}から出る線がない`);
    }
  });

  it("分類器のクラスと、IF/ELSEの条件・ELSEから、すべて線が出ている", () => {
    for (const n of nodes) {
      const handles = new Set(edges.filter((e) => e.source === n.id).map((e) => e.sourceHandle));
      if (n.data.type === "question-classifier")
        for (const c of n.data.classes as { id: string }[]) assert.ok(handles.has(c.id), `${n.id}の${c.id}`);
      if (n.data.type === "if-else") {
        for (const c of n.data.cases as { case_id: string }[]) assert.ok(handles.has(c.case_id), `${n.id}の${c.case_id}`);
        assert.ok(handles.has("false"), `${n.id}のELSE`);
      }
    }
  });

  it("参照している変数があり、参照先のノードはどの道でも先に通る", () => {
    const dom = dominators();
    const conversationNames = CONVERSATION_VARIABLES.map(([name]) => name);
    for (const n of nodes) {
      for (const [head, name] of referencesOf(n)) {
        const where = `${n.id}が参照する${head}.${name}`;
        if (head === "sys") assert.ok(["query", "files", "conversation_id"].includes(name!), where);
        else if (head === "env") assert.ok(["API_BASE_URL", "API_SECRET"].includes(name!), where);
        else if (head === "conversation") assert.ok(conversationNames.includes(name!), where);
        else if (head === "context") assert.ok((n.data.context as { enabled: boolean } | undefined)?.enabled, where);
        else {
          const target = byId.get(head!);
          assert.ok(target, `${where}：ノードがない`);
          assert.ok(outputsOf(target).includes(name!), `${where}：出力がない`);
          assert.ok(dom.get(n.id)!.has(head!), `${where}：先に通らない道がある`);
        }
      }
    }
  });

  it("分類器のクラス名は、route.jsで分類のコードに変わる", () => {
    const route = loadCodeNode("route.js");
    for (const c of CLASSIFY_CLASSES) {
      const out = route({ class_name: c.name, last_category: "stock" });
      assert.equal(out.category, c.id === "staff" ? "stock" : c.id, c.name);
    }
  });

  it("判定に失敗したとき（最初のクラスになる）は、今の流れを続ける", () => {
    const firstClass = (id: string) => (byId.get(id)!.data.classes as { id: string }[])[0]!.id;
    assert.equal(firstClass("collect_check"), "reply");
    assert.equal(firstClass("decide"), "other");
  });

  it("新しい話題に移るときは、前の内容と注文番号を消し、名前と連絡先は残す", () => {
    for (const id of ["save_route", "save_stock", "start_collect"]) {
      const items = byId.get(id)!.data.items as { variable_selector: string[]; operation: string }[];
      const cleared = items.filter((i) => i.operation === "clear").map((i) => i.variable_selector[1]);
      assert.ok(cleared.includes("details") && cleared.includes("order_number"), id);
      assert.ok(!cleared.includes("customer_name") && !cleared.includes("contact_value"), id);
    }
  });

  it("シークレットの値は入っていない", () => {
    const secret = dsl.workflow.environment_variables.find((v) => v.name === "API_SECRET");
    assert.equal(secret?.value_type, "secret");
    assert.equal(secret?.value, "");
  });

  it("回答のLLMは、失敗したら再試行し、それでもだめなら定型文を返す", () => {
    for (const n of nodes.filter((x) => x.data.type === "llm")) {
      assert.deepEqual(n.data.retry_config, { retry_enabled: true, max_retries: 3, retry_interval: 2000 }, n.id);
      assert.equal(n.data.error_strategy, "default-value", n.id);
    }
  });

  it("無料枠のあるモデルだけを使い、分類・抽出と回答でモデルを分ける", () => {
    const modelOf = (type: string) =>
      new Set(nodes.filter((x) => x.data.type === type).map((x) => (x.data.model as { name: string }).name));
    assert.deepEqual([...modelOf("question-classifier")], ["gemini-3.1-flash-lite"]);
    assert.deepEqual([...modelOf("parameter-extractor")], ["gemini-3.1-flash-lite"]);
    assert.deepEqual([...modelOf("llm")], ["gemini-3.5-flash-lite"]);
  });
});
