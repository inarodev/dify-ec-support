import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { z } from "zod";
import { yen } from "@/lib/catalog";

const categorySchema = z.enum(["トップス", "ボトムス", "アウター", "小物"]);
const modelKeySchema = z.enum(["men", "women"]);

const brandSchema = z.object({
  id: z.string(),
  name: z.string(),
  kana: z.string(),
  concept: z.string(),
  sizeFeel: z.string(),
  sizeAdvice: z.string(),
  sizeNotation: z.string(),
});

const productSchema = z.object({
  id: z.string(),
  brandId: z.string(),
  name: z.string(),
  category: categorySchema,
  itemType: z.string(),
  gender: z.enum(["レディース", "メンズ", "ユニセックス"]),
  price: z.int(),
  material: z.string(),
  description: z.string(),
  colors: z.array(z.string()),
  sizes: z.array(z.string()),
  measurements: z.object({
    columns: z.array(z.string()),
    rows: z.record(z.string(), z.array(z.union([z.number(), z.string()]))),
  }),
  modelWear: z.array(
    z.object({ model: modelKeySchema, size: z.string(), fit: z.string() }),
  ),
  care: z.string(),
  stock: z.record(z.string(), z.record(z.string(), z.int().min(0))),
});

const catalogSchema = z.object({
  brands: z.array(brandSchema),
  models: z.record(
    modelKeySchema,
    z.object({ label: z.string(), height: z.number(), usualSize: z.string() }),
  ),
  products: z.array(productSchema),
});

type Category = z.infer<typeof categorySchema>;
type Brand = z.infer<typeof brandSchema>;
type Product = z.infer<typeof productSchema>;
type Catalog = z.infer<typeof catalogSchema>;
type Item = Product & { brand: Brand };

const ROOT = join(import.meta.dirname, "../..");
const INPUT = join(ROOT, "src/data/products.json");
const KNOWLEDGE_OUT = join(ROOT, "knowledge/products.md");
const SEED_OUT = join(ROOT, "db/seed/products.sql");

// Difyのナレッジを作るとき、「区切り文字」に同じものを入れる（docs/dify-setup.md）
const CHUNK_SEPARATOR = "\n\n---\n\n";

// 税込の価格帯（docs/specification.md）
function priceRange(p: Product): [number, number] {
  if (p.category === "アウター") return [30000, 50000];
  if (p.category === "小物") return [5000, 15000];
  if (p.category === "ボトムス") return [15000, 22000];
  if (p.itemType === "Tシャツ") return [6000, 9000];
  return [12000, 25000];
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function validate(catalog: Catalog): string[] {
  const errors: string[] = [];
  const brandIds = new Set(catalog.brands.map((b) => b.id));
  const seenIds = new Set<string>();

  for (const p of catalog.products) {
    const err = (message: string) => errors.push(`${p.id}：${message}`);

    if (seenIds.has(p.id)) err("品番が重複しています");
    seenIds.add(p.id);

    if (!brandIds.has(p.brandId)) err(`ブランド${p.brandId}が見つかりません`);
    if (!p.id.startsWith(`${p.brandId}-`)) {
      err("品番の頭がブランドIDと合っていません");
    }

    const [min, max] = priceRange(p);
    if (p.price < min || p.price > max) {
      err(`価格${p.price}円が価格帯（${min}〜${max}円）の外です`);
    }

    const rowSizes = Object.keys(p.measurements.rows);
    if (!sameList(rowSizes, p.sizes)) {
      err("サイズ表のサイズがsizesと一致しません");
    }
    for (const [size, values] of Object.entries(p.measurements.rows)) {
      if (values.length !== p.measurements.columns.length) {
        err(`サイズ表の${size}の列数が合いません`);
      }
    }

    if (!sameList(Object.keys(p.stock), p.colors)) {
      err("在庫の色がcolorsと一致しません");
    }
    for (const [color, bySize] of Object.entries(p.stock)) {
      if (!sameList(Object.keys(bySize), p.sizes)) {
        err(`在庫の${color}のサイズがsizesと一致しません`);
      }
    }

    for (const w of p.modelWear) {
      if (!p.sizes.includes(w.size)) {
        err(`モデルの着用サイズ${w.size}がsizesにありません`);
      }
    }
  }
  return errors;
}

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

function categoryChunk(category: Category, items: Item[]): string {
  const rows = items
    .filter((p) => p.category === category)
    .map((p) => [
      p.id,
      p.name,
      p.itemType,
      p.brand.name,
      p.gender,
      yen(p.price),
    ]);
  return [
    `## 商品一覧：${category}`,
    "",
    table(["品番", "商品名", "種類", "ブランド", "対象", "価格（税込）"], rows),
  ].join("\n");
}

function productChunk(p: Item, models: Catalog["models"]): string {
  const { brand } = p;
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

function buildChunks(catalog: Catalog, items: Item[]): string[] {
  const intro = [
    "<!-- このファイルはsrc/data/products.jsonから自動で生成しています。直接編集せず、npm run generate:productsで作り直してください。 -->",
    "",
    "# 商品データ",
    "",
    `SAMPLE SELECT SHOPで扱う${catalog.brands.length}ブランド・${catalog.products.length}点の商品情報です。在庫の有無はこの資料ではわかりません。`,
  ].join("\n");
  return [
    intro,
    ...catalog.brands.map((brand) => brandChunk(brand, items)),
    ...categorySchema.options.map((category) => categoryChunk(category, items)),
    ...items.map((item) => productChunk(item, catalog.models)),
  ];
}

const sqlText = (s: string) => `'${s.replaceAll("'", "''")}'`;

function buildSeed(items: Item[]): string {
  const productValues = items.map((p) =>
    [
      sqlText(p.id),
      sqlText(p.name),
      sqlText(p.brand.name),
      sqlText(p.category),
      sqlText(p.itemType),
      sqlText(p.gender),
      p.price,
    ].join(", "),
  );
  const stockValues = items.flatMap((p) =>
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

const parsed = catalogSchema.safeParse(JSON.parse(readFileSync(INPUT, "utf8")));
if (!parsed.success) {
  console.error("products.jsonの形が正しくありません。");
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}
const catalog = parsed.data;

const errors = validate(catalog);
if (errors.length > 0) {
  console.error(`products.jsonに${errors.length}件の問題があります。`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

const items = catalog.products.flatMap((product): Item[] => {
  const brand = catalog.brands.find(({ id }) => id === product.brandId);
  return brand ? [{ ...product, brand }] : [];
});
const chunks = buildChunks(catalog, items);
write(KNOWLEDGE_OUT, `${chunks.join(CHUNK_SEPARATOR)}\n`);
write(SEED_OUT, buildSeed(items));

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
