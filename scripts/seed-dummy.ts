// ダミーの会話ログと問い合わせを、今日を基準に作ってD1に入れる（今ある問い合わせと会話ログは消える）
// 実行：npm run db:dummy:local（手元のD1）／npm run db:dummy:remote（本番のD1）
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCalendar } from "../src/lib/business-days.ts";
import { generateDummyData, toReplaceSql } from "../src/lib/dummy-data.ts";

const target = process.argv[2];
if (target !== "--local" && target !== "--remote") {
  console.error("使い方：node scripts/seed-dummy.ts --local か --remote");
  process.exit(1);
}

const root = join(import.meta.dirname, "..");
const readJson = <T>(path: string) => JSON.parse(readFileSync(join(root, path), "utf8")) as T;
const holidays = readJson<{ closedDays: { date: string }[] }>("data/holidays.json");
const catalog = readJson<{ products: { id: string; name: string; colors: string[]; sizes: string[] }[] }>(
  "data/products.json",
);

const data = generateDummyData({
  now: new Date(),
  days: 30,
  calendar: createCalendar(holidays.closedDays.map((d) => d.date)),
  products: catalog.products.map(({ id, name, colors, sizes }) => ({ id, name, colors, sizes })),
});

// wranglerにはファイルで渡す（コマンドラインに収まらない長さになるため）
const dir = mkdtempSync(join(tmpdir(), "dummy-"));
const file = join(dir, "dummy.sql");
writeFileSync(file, toReplaceSql(data).join("\n"));
try {
  execFileSync("npx", ["wrangler", "d1", "execute", "DB", target, "--file", file], { cwd: root, stdio: "inherit" });
  console.log(`会話ログ${data.logs.length}件、問い合わせ${data.inquiries.length}件を入れました`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
