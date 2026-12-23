// 在庫確認API（Difyから呼ぶ）
// GET /api/stock?product=品番か商品名&color=色&size=サイズ（colorとsizeは省略できる）
// 返すのはシステム上の在庫数。実店舗と在庫を共有しているため、実際の在庫はスタッフが確認する。
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { authorize, errorResponse, issuesOf, optionalText } from "@/lib/api";
import {
  compareSizes,
  findProducts,
  matchColor,
  matchSize,
} from "@/lib/product-match";

const STOCK_NOTE =
  "システム上の在庫数です。実店舗と在庫を共有しているため、実際の在庫はスタッフが確認してご連絡します。";

const Query = z.object({
  product: z.string().trim().min(1).max(100),
  color: optionalText(30),
  size: optionalText(10),
});

type ProductRow = {
  id: string;
  name: string;
  brand: string;
  item_type: string;
  price: number;
};
type StockRow = { color: string; size: string; quantity: number };

export async function GET(request: Request) {
  const unauthorized = await authorize(request);
  if (unauthorized) return unauthorized;

  const parsed = Query.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success)
    return errorResponse(400, "invalid_query", issuesOf(parsed.error));
  const query = parsed.data;

  const db = getCloudflareContext().env.DB;
  const { results: products } = await db
    .prepare("SELECT id, name, brand, item_type, price FROM products")
    .all<ProductRow>();
  const matches = findProducts(products, query.product);

  // 商品が1つに決まらないときは、候補を返してボットに聞き返してもらう
  if (matches.length !== 1) {
    return Response.json({
      found: false,
      candidates: matches.map((p) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
      })),
      message:
        matches.length === 0
          ? `「${query.product}」に当てはまる商品が見つかりませんでした。商品名か品番を確認してください。`
          : `「${query.product}」に当てはまる商品が${matches.length}点あります。どの商品か確認してください。`,
    });
  }

  const product = matches[0];
  // ORDER BY rowidで、登録した順（products.jsonの色の順）に並べる
  const { results: stocks } = await db
    .prepare(
      "SELECT color, size, quantity FROM stocks WHERE product_id = ?1 ORDER BY rowid",
    )
    .bind(product.id)
    .all<StockRow>();
  const colors = [...new Set(stocks.map((s) => s.color))];
  const sizes = [...new Set(stocks.map((s) => s.size))].sort(compareSizes);

  const color = query.color ? matchColor(colors, query.color) : null;
  const size = query.size ? matchSize(sizes, query.size) : null;
  const colorOffered = !query.color || color !== null;
  const sizeOffered = !query.size || size !== null;

  const items =
    colorOffered && sizeOffered
      ? stocks
          .filter(
            (s) =>
              (color === null || s.color === color) &&
              (size === null || s.size === size),
          )
          .sort(
            (a, b) =>
              colors.indexOf(a.color) - colors.indexOf(b.color) ||
              compareSizes(a.size, b.size),
          )
      : [];

  const label = `${product.name}（${product.id}）`;
  let message: string;
  if (!colorOffered) {
    message = `${label}に「${query.color}」の色はありません。展開している色：${colors.join("、")}`;
  } else if (!sizeOffered) {
    message = `${label}に「${query.size}」のサイズはありません。展開しているサイズ：${sizes.join("、")}`;
  } else if (color && size) {
    const quantity = items[0]?.quantity ?? 0;
    message =
      quantity > 0
        ? `${label}の${color}・${size}は、システム上の在庫が${quantity}点あります。`
        : `${label}の${color}・${size}は、システム上の在庫がありません（0点）。`;
  } else {
    // まだ決まっていない項目だけを聞く（サイズがFREEだけの小物なら色だけ）
    const missing = [
      !color && colors.length > 1 ? "色" : null,
      !size && sizes.length > 1 ? "サイズ" : null,
    ].filter((v) => v !== null);
    message =
      missing.length > 0
        ? `${label}の在庫の一覧です。${missing.join("と")}がわかれば、1つに絞って確認できます。`
        : `${label}の在庫の一覧です。`;
  }

  return Response.json({
    found: true,
    product: {
      id: product.id,
      name: product.name,
      brand: product.brand,
      price: product.price,
    },
    colors,
    sizes,
    requested: {
      color: color ?? query.color ?? null,
      size: size ?? query.size ?? null,
    },
    color_offered: colorOffered,
    size_offered: sizeOffered,
    items,
    message,
    note: STOCK_NOTE,
  });
}
