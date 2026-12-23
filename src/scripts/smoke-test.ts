// デプロイしたAPIの動作確認。在庫APIを読むだけで、DBは書き換えない。
// 実行例：BASE_URL=https://<Workerのドメイン> API_SECRET=<シークレット> npm run smoke

// importもexportもないファイルは「モジュール」と見なされず、トップレベルのawaitが使えない。空のexportでモジュールにする
export {};

const baseUrl = process.env.BASE_URL?.replace(/\/+$/, "");
const secret = process.env.API_SECRET;
if (!baseUrl || !secret) {
  console.error("BASE_URLとAPI_SECRETを指定してください。");
  process.exit(1);
}

type StockBody = {
  found?: boolean;
  items?: { quantity: number }[];
  message?: string;
};

/** 在庫APIを呼ぶ。つながらないときはstatusを0にして返す */
async function getStock(params: Record<string, string>, withSecret: boolean) {
  try {
    const response = await fetch(
      `${baseUrl}/api/stock?${new URLSearchParams(params)}`,
      {
        headers: withSecret ? { Authorization: `Bearer ${secret}` } : {},
      },
    );
    const body = (await response.json().catch(() => ({}))) as StockBody;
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

// 1. シークレットなしでは401になる
const noAuth = await getStock({ product: "PF-001" }, false);
check("シークレットなしは拒否", noAuth.status === 401, `HTTP ${noAuth.status}`);

// 2. シークレットありで商品が見つかる（シークレットの登録とD1の商品データを確認）
const found = await getStock({ product: "PF-001" }, true);
check(
  "シークレットありで商品が見つかる",
  found.status === 200 && found.body.found === true,
  `HTTP ${found.status}`,
);

// 3. 在庫数がシードどおり（PF-001のブラック・Mは0）
const zero = await getStock(
  { product: "PF-001", color: "ブラック", size: "M" },
  true,
);
check(
  "在庫数がシードどおり",
  zero.body.items?.[0]?.quantity === 0,
  zero.body.message ?? `HTTP ${zero.status}`,
);

if (failed > 0) {
  console.error(`${failed}件の確認に失敗しました。`);
  process.exit(1);
}
console.log("すべて確認できました。");
