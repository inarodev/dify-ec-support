import { z } from "zod";

// 本番に使うので、在庫APIを読むだけにして、DBは書き換えない

const baseUrl = process.env.BASE_URL?.replace(/\/+$/, "");
const secret = process.env.API_SECRET;
if (!baseUrl || !secret) {
  console.error("BASE_URLとAPI_SECRETを指定してください。");
  process.exit(1);
}

const stockBodySchema = z.object({
  found: z.boolean().optional(),
  items: z.array(z.object({ quantity: z.number() })).optional(),
  message: z.string().optional(),
});

async function getStock(params: Record<string, string>, withSecret: boolean) {
  try {
    const response = await fetch(
      `${baseUrl}/api/stock?${new URLSearchParams(params)}`,
      {
        headers: withSecret ? { Authorization: `Bearer ${secret}` } : {},
      },
    );
    const json: unknown = await response.json().catch(() => null);
    const body = stockBodySchema.safeParse(json).data;
    return { status: response.status, body };
  } catch (error) {
    console.error(
      `${baseUrl}に接続できませんでした（${error instanceof Error ? error.message : error}）`,
    );
    process.exit(1);
  }
}

let failed = 0;
function check(name: string, ok: boolean, detail: string) {
  console.log(`${ok ? "✓" : "✗"} ${name}：${detail}`);
  if (!ok) failed++;
}

const noAuth = await getStock({ product: "PF-001" }, false);
check("シークレットなしは拒否", noAuth.status === 401, `HTTP ${noAuth.status}`);

const found = await getStock({ product: "PF-001" }, true);
check(
  "シークレットありで商品が見つかる",
  found.status === 200 && found.body?.found === true,
  `HTTP ${found.status}`,
);

// PF-001のブラック・Mは、シードで0にしてある
const zero = await getStock(
  { product: "PF-001", color: "ブラック", size: "M" },
  true,
);
check(
  "在庫数がシードどおり",
  zero.body?.items?.[0]?.quantity === 0,
  zero.body?.message ?? `HTTP ${zero.status}`,
);

if (failed > 0) {
  console.error(`${failed}件の確認に失敗しました。`);
  process.exit(1);
}
console.log("すべて確認できました。");
