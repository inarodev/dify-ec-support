// コードノードのJavaScriptを、Difyに埋め込む形にする（テストとDSLの生成で使う）
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const ROOT = join(import.meta.dirname, "../..");

type Holidays = { closedDays: { date: string }[] };

/** dify/code/のファイルを読み、休業日の一覧を差し込んだソースを返す */
export function codeNodeSource(fileName: string): string {
  const source = readFileSync(join(ROOT, "dify/code", fileName), "utf8");
  const holidays = JSON.parse(
    readFileSync(join(ROOT, "src/data/holidays.json"), "utf8"),
  ) as Holidays;
  return source.replace(
    "/* @closed-dates */ []",
    JSON.stringify(holidays.closedDays.map((d) => d.date)),
  );
}

/**
 * コードノードのmain関数を、テストから呼べる形で取り出す。
 * vmで別の実行環境として動かし、Difyと同じく他のファイルを読めない状態にする。
 * 戻り値はJSONを通して、テストで比べやすい普通のオブジェクトにする。
 */
export function loadCodeNode(
  fileName: string,
): (inputs: Record<string, unknown>) => Record<string, unknown> {
  const main = vm.runInNewContext(`${codeNodeSource(fileName)}\nmain;`) as (
    inputs: unknown,
  ) => unknown;
  return (inputs) =>
    JSON.parse(JSON.stringify(main(inputs))) as Record<string, unknown>;
}
