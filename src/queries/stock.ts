import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { ProductRow, StockRow } from "@/types/stock";

export async function listProducts(): Promise<ProductRow[]> {
  const { results } = await getCloudflareContext()
    .env.DB.prepare("SELECT id, name, brand, item_type, price FROM products")
    .all<ProductRow>();
  return results;
}

export async function listStocks(productId: string): Promise<StockRow[]> {
  // rowidの順にすると、products.jsonの色の順に並ぶ
  const { results } = await getCloudflareContext()
    .env.DB.prepare(
      "SELECT color, size, quantity FROM stocks WHERE product_id = ?1 ORDER BY rowid",
    )
    .bind(productId)
    .all<StockRow>();
  return results;
}
