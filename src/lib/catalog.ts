// 商品データ（data/products.json）を、ショップの画面で使いやすい形で読み出す
import catalog from "../../data/products.json";

export const products = catalog.products;
export const brands = catalog.brands;

export function brandName(brandId: string): string {
  return brands.find((b) => b.id === brandId)?.name ?? "";
}

/** 価格の表示（例：7,700円） */
export const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

/** サイズの範囲（例：S〜XL、1〜3、FREE） */
export function sizeRange(sizes: string[]): string {
  return sizes.length > 1 ? `${sizes[0]}〜${sizes.at(-1)}` : sizes[0];
}
