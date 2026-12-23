import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderDsl } from "@/dify/dsl";

writeFileSync(
  join(import.meta.dirname, "../../dify/inquiry-bot.yml"),
  renderDsl(),
);
console.log("dify/inquiry-bot.ymlを書き出しました");
