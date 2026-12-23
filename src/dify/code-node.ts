import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import holidays from "@/data/holidays.json";

const CODE_DIR = join(import.meta.dirname, "../../dify/code");

type Values = Record<string, unknown>;

/** コードノードはほかのファイルを読めないので、休業日の一覧をコードの中に差し込む */
export function codeNodeSource(fileName: string): string {
  const source = readFileSync(join(CODE_DIR, fileName), "utf8");
  return source.replace(
    "/* @closed-dates */ []",
    JSON.stringify(holidays.closedDays.map((day) => day.date)),
  );
}

/** コードノードのmain関数を、Difyと同じく、ほかのファイルを読めない環境で動かす */
export function loadCodeNode(fileName: string): (inputs: Values) => Values {
  const main: (inputs: Values) => unknown = vm.runInNewContext(
    `${codeNodeSource(fileName)}\nmain;`,
  );
  // 別の環境で作られたオブジェクトは、テストで比べると違うものと判定されるので、作り直す
  return (inputs) => JSON.parse(JSON.stringify(main(inputs)));
}
