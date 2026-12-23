import catalog from "@/data/products.json";

export const { products, brands } = catalog;

export type Product = (typeof products)[number];
export type Brand = (typeof brands)[number];

export function brandName(brandId: string): string {
  return brands.find((brand) => brand.id === brandId)?.name ?? "";
}

export function yen(amount: number): string {
  return `${amount.toLocaleString("ja-JP")}円`;
}

export function sizeRange(sizes: string[]): string {
  return sizes.length > 1 ? `${sizes[0]}〜${sizes.at(-1)}` : sizes[0];
}
