// DifyのチャットフローのDSLを作り、dify/inquiry-bot.ymlに書き出す（npm run build:dify）
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderDsl } from "../dify/dsl.ts";

const out = join(import.meta.dirname, "../dify/inquiry-bot.yml");
writeFileSync(out, renderDsl());
console.log(`dify/inquiry-bot.ymlを書き出しました`);
