import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { products } from "@/lib/catalog";
import { DEMO_DAYS, generateDummyData, toReplaceSql } from "@/lib/dummy-data";
import { shopCalendar } from "@/lib/shop-calendar";

const TARGETS = ["--local", "--remote"];

const target = process.argv[2];
if (!TARGETS.includes(target)) {
  const commands = TARGETS.map((t) => t.replace("--", "npm run db:dummy:"));
  console.error(`${commands.join("か、")}で実行してください`);
  process.exit(1);
}

const data = generateDummyData({
  now: new Date(),
  days: DEMO_DAYS,
  calendar: shopCalendar,
  products,
});

// コマンドラインに収まらない長さになるので、ファイルで渡す
const dir = mkdtempSync(join(tmpdir(), "dummy-"));
const file = join(dir, "dummy.sql");
writeFileSync(file, toReplaceSql(data).join("\n"));
try {
  execFileSync(
    "npx",
    ["wrangler", "d1", "execute", "DB", target, "--file", file],
    { stdio: "inherit" },
  );
  console.log(
    `会話ログ${data.logs.length}件、問い合わせ${data.inquiries.length}件を入れました`,
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
