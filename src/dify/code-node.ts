import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import holidays from "@/data/holidays.json";

const CODE_DIR = join(import.meta.dirname, "../../dify/code");
const KNOWLEDGE_DIR = join(import.meta.dirname, "../../knowledge");

/** Difyのナレッジと、そこに登録したファイル（knowledge/の中） */
export type Dataset = { id: string; fileName: string };

type Values = Record<string, unknown>;

export function knowledgeText({ fileName }: Dataset): string {
  return readFileSync(join(KNOWLEDGE_DIR, fileName), "utf8")
    .replace(/^<!--[\s\S]*?-->\s*/, "") // 生成したファイルであることの注意書き
    .trim();
}

/** コードノードはほかのファイルを読めないので、休業日の一覧と資料の全文をコードの中に差し込む */
export function codeNodeSource(
  fileName: string,
  datasets: Dataset[] = [],
): string {
  const source = readFileSync(join(CODE_DIR, fileName), "utf8");
  const texts = datasets.map((d) => ({ id: d.id, text: knowledgeText(d) }));
  // 文字列で渡すと、資料の中の「$」が置き換えの記号として扱われるので、関数で渡す
  return source
    .replace("/* @closed-dates */ []", () =>
      JSON.stringify(holidays.closedDays.map((day) => day.date)),
    )
    .replace("/* @datasets */ []", () => JSON.stringify(texts));
}

/** コードノードのmain関数を、Difyと同じく、ほかのファイルを読めない環境で動かす */
export function loadCodeNode(
  fileName: string,
  datasets?: Dataset[],
): (inputs: Values) => Values {
  const main: (inputs: Values) => unknown = vm.runInNewContext(
    `${codeNodeSource(fileName, datasets)}\nmain;`,
  );
  // 別の環境で作られたオブジェクトは、テストで比べると違うものと判定されるので、作り直す
  return (inputs) => JSON.parse(JSON.stringify(main(inputs)));
}
