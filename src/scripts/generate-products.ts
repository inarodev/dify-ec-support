// data/products.jsonから、Difyのナレッジ用Markdownと、D1のシードSQLを生成する。
// 実行：node scripts/generate-products.ts
// 商品データの正はproducts.jsonだけにし、ナレッジとD1で価格や色の表記がずれないようにする。

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// as constを付けると、配列の中身が「ただのstring」ではなく決まった文字列として扱われる。
// そこから「この4つのどれか」という型（Category）を作れる。
const CATEGORIES = ["トップス", "ボトムス", "アウター", "小物"] as const;
type Category = (typeof CATEGORIES)[number];

type ModelKey = "men" | "women";

type Brand = {
  id: string;
  name: string;
  kana: string;
  concept: string;
  sizeFeel: string;
  sizeAdvice: string;
  sizeNotation: string;
};

type Model = { label: string; height: number; usualSize: string };

type Product = {
  id: string;
  brandId: string;
  name: string;
  category: Category;
  itemType: string;
  gender: "レディース" | "メンズ" | "ユニセックス";
  price: number;
  material: string;
  description: string;
  colors: string[];
  sizes: string[];
  measurements: {
    columns: string[];
    // Record<K, V>は「キーがK、値がV」のオブジェクトの型。ここでは「サイズ名 → 寸法の配列」
    rows: Record<string, (number | string)[]>;
  };
  modelWear: { model: ModelKey; size: string; fit: string }[];
  care: string;
  // 色 → サイズ → 在庫数
  stock: Record<string, Record<string, number>>;
};

type Catalog = {
  brands: Brand[];
  models: Record<ModelKey, Model>;
  products: Product[];
};

const ROOT = join(import.meta.dirname, "../..");
const INPUT = join(ROOT, "src/data/products.json");
const KNOWLEDGE_OUT = join(ROOT, "knowledge/products.md");
const SEED_OUT = join(ROOT, "db/seed/products.sql");

// Difyでチャンクを区切る文字列。ナレッジ作成時の「区切り文字」に同じものを入れる
const CHUNK_SEPARATOR = "\n\n---\n\n";

// 仕様書の価格帯（税込）
function priceRange(p: Product): [number, number] {
  if (p.category === "アウター") return [30000, 50000];
  if (p.category === "小物") return [5000, 15000];
  if (p.category === "ボトムス") return [15000, 22000];
  if (p.itemType === "Tシャツ") return [6000, 9000];
  return [12000, 25000]; // シャツ・ニット
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

// データの矛盾を探す。1つでも見つかれば生成しない
function validate(catalog: Catalog): string[] {
  const errors: string[] = [];
  const brandIds = new Set(catalog.brands.map((b) => b.id));
  const seenIds = new Set<string>();

  for (const p of catalog.products) {
    const err = (message: string) => errors.push(`${p.id}：${message}`);

    if (seenIds.has(p.id)) err("品番が重複しています");
    seenIds.add(p.id);

    if (!brandIds.has(p.brandId)) err(`ブランド${p.brandId}が見つかりません`);
    if (!p.id.startsWith(`${p.brandId}-`))
      err("品番の頭がブランドIDと合っていません");
    // includesの引数はCategory型を求めるため、JSONから来た値をstringとして比べる
    if (!(CATEGORIES as readonly string[]).includes(p.category))
      err(`カテゴリ「${p.category}」は使えません`);

    const [min, max] = priceRange(p);
    if (!Number.isInteger(p.price) || p.price < min || p.price > max) {
      err(`価格${p.price}円が価格帯（${min}〜${max}円）の外です`);
    }

    const rowSizes = Object.keys(p.measurements.rows);
    if (!sameList(rowSizes, p.sizes))
      err("サイズ表のサイズがsizesと一致しません");
    for (const [size, values] of Object.entries(p.measurements.rows)) {
      if (values.length !== p.measurements.columns.length)
        err(`サイズ表の${size}の列数が合いません`);
    }

    if (!sameList(Object.keys(p.stock), p.colors))
      err("在庫の色がcolorsと一致しません");
    for (const [color, bySize] of Object.entries(p.stock)) {
      if (!sameList(Object.keys(bySize), p.sizes))
        err(`在庫の${color}のサイズがsizesと一致しません`);
      for (const [size, quantity] of Object.entries(bySize)) {
        if (!Number.isInteger(quantity) || quantity < 0)
          err(`在庫の${color}・${size}が0以上の整数ではありません`);
      }
    }

    for (const w of p.modelWear) {
      if (!(w.model in catalog.models)) err(`モデル${w.model}が見つかりません`);
      if (!p.sizes.includes(w.size))
        err(`モデルの着用サイズ${w.size}がsizesにありません`);
    }
  }
  return errors;
}

// src/lib/catalog.tsのyenと同じ。catalog.tsはJSONをimport属性なしで読むので、Node.jsで直接動くこのスクリプトからは読み込めない
const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

function table(header: string[], rows: (string | number)[][]): string {
  const line = (cells: (string | number)[]) => `| ${cells.join(" | ")} |`;
  return [line(header), line(header.map(() => "---")), ...rows.map(line)].join(
    "\n",
  );
}

function brandChunk(brand: Brand, products: Product[]): string {
  const items = products
    .filter((p) => p.brandId === brand.id)
    .map((p) => `${p.name}（${p.id}）`)
    .join("、");
  return [
    `## ブランド：${brand.name}（${brand.kana}）`,
    "",
    `- 特徴：${brand.concept}`,
    `- サイズ感：${brand.sizeFeel}。${brand.sizeAdvice}`,
    `- サイズ表記：${brand.sizeNotation}`,
    `- 取扱い商品：${items}`,
  ].join("\n");
}

function categoryChunk(
  category: Category,
  products: Product[],
  brands: Map<string, Brand>,
): string {
  const rows = products
    .filter((p) => p.category === category)
    .map((p) => [
      p.id,
      p.name,
      p.itemType,
      brands.get(p.brandId)!.name,
      p.gender,
      yen(p.price),
    ]);
  // 「!」は「ここでは必ず値がある」とTypeScriptに伝える書き方。品番のブランドはvalidateで確認済み
  return [
    `## 商品一覧：${category}`,
    "",
    table(["品番", "商品名", "種類", "ブランド", "対象", "価格（税込）"], rows),
  ].join("\n");
}

function productChunk(
  p: Product,
  brand: Brand,
  models: Record<ModelKey, Model>,
): string {
  const lines = [
    `## ${p.name}（${p.id}）`,
    "",
    `- 品番：${p.id}`,
    `- ブランド：${brand.name}（${brand.kana}）`,
    `- 種類：${p.category}（${p.itemType}）`,
    `- 対象：${p.gender}`,
    `- 価格：${yen(p.price)}（税込）`,
    `- 素材：${p.material}`,
    `- 色：${p.colors.join("、")}`,
    `- サイズ：${p.sizes.join("、")}`,
    `- 説明：${p.description}`,
    `- ブランドのサイズ感：${brand.sizeFeel}。${brand.sizeAdvice}`,
  ];
  if (p.modelWear.length > 0) {
    const wear = p.modelWear
      .map((w) => {
        const m = models[w.model];
        return `${m.label}（身長${m.height}cm・普段${m.usualSize}サイズ）がサイズ${w.size}を着用し、${w.fit}`;
      })
      .join("。");
    lines.push(`- 着用モデル：${wear}。`);
  }
  lines.push(`- お手入れ：${p.care}`);
  lines.push("", "サイズ表（単位：cm）", "");
  const rows = p.sizes.map((size) => [size, ...p.measurements.rows[size]]);
  lines.push(table(["サイズ", ...p.measurements.columns], rows));
  return lines.join("\n");
}

function buildKnowledge(catalog: Catalog): {
  markdown: string;
  chunks: string[];
} {
  const brands = new Map(catalog.brands.map((b) => [b.id, b]));
  const intro = [
    "<!-- このファイルはsrc/data/products.jsonから自動で生成しています。直接編集せず、npm run generate:productsで作り直してください。 -->",
    "",
    "# 商品データ",
    "",
    `SAMPLE SELECT SHOPで扱う${catalog.brands.length}ブランド・${catalog.products.length}点の商品情報です。在庫の有無はこの資料ではわかりません。`,
  ].join("\n");
  const chunks = [
    intro,
    ...catalog.brands.map((b) => brandChunk(b, catalog.products)),
    ...CATEGORIES.map((c) => categoryChunk(c, catalog.products, brands)),
    ...catalog.products.map((p) =>
      productChunk(p, brands.get(p.brandId)!, catalog.models),
    ),
  ];
  return { markdown: chunks.join(CHUNK_SEPARATOR) + "\n", chunks };
}

// SQLの文字列。シングルクォートは2つ重ねてエスケープする
const sqlText = (s: string) => `'${s.replaceAll("'", "''")}'`;

function buildSeed(catalog: Catalog): string {
  const brands = new Map(catalog.brands.map((b) => [b.id, b]));
  const productValues = catalog.products.map((p) =>
    [
      sqlText(p.id),
      sqlText(p.name),
      sqlText(brands.get(p.brandId)!.name),
      sqlText(p.category),
      sqlText(p.itemType),
      sqlText(p.gender),
      p.price,
    ].join(", "),
  );
  const stockValues = catalog.products.flatMap((p) =>
    Object.entries(p.stock).flatMap(([color, bySize]) =>
      Object.entries(bySize).map(([size, quantity]) =>
        [sqlText(p.id), sqlText(color), sqlText(size), quantity].join(", "),
      ),
    ),
  );
  const values = (rows: string[]) => rows.map((r) => `  (${r})`).join(",\n");
  return [
    "-- このファイルはsrc/data/products.jsonから自動で生成しています。直接編集しないでください。",
    "DELETE FROM stocks;",
    "DELETE FROM products;",
    "",
    "INSERT INTO products (id, name, brand, category, item_type, gender, price) VALUES",
    values(productValues) + ";",
    "",
    "INSERT INTO stocks (product_id, color, size, quantity) VALUES",
    values(stockValues) + ";",
    "",
  ].join("\n");
}

function write(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

// JSON.parseの戻り値は型がわからない（any）ので、asでCatalog型として扱う。中身はvalidateで確かめる
const catalog = JSON.parse(readFileSync(INPUT, "utf8")) as Catalog;

const errors = validate(catalog);
if (errors.length > 0) {
  console.error(`products.jsonに${errors.length}件の問題があります。`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

const { markdown, chunks } = buildKnowledge(catalog);
write(KNOWLEDGE_OUT, markdown);
write(SEED_OUT, buildSeed(catalog));

const stockCells = catalog.products.flatMap((p) =>
  Object.values(p.stock).flatMap((bySize) => Object.values(bySize)),
);
console.log(
  `生成しました：knowledge/products.md（${chunks.length}チャンク、最長${Math.max(...chunks.map((c) => c.length))}文字）`,
);
console.log(
  `生成しました：db/seed/products.sql（商品${catalog.products.length}件、在庫${stockCells.length}行）`,
);
console.log(
  `在庫0：${stockCells.filter((q) => q === 0).length}行、残り1〜2点：${stockCells.filter((q) => q === 1 || q === 2).length}行`,
);
