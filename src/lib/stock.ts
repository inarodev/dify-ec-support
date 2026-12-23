import { compareSizes, matchColor, matchSize } from "@/lib/product-match";
import type { StockQuery } from "@/schemas/stock";

export type ProductRow = {
  id: string;
  name: string;
  brand: string;
  item_type: string;
  price: number;
};

export type StockRow = { color: string; size: string; quantity: number };

const STOCK_NOTE =
  "システム上の在庫数です。実店舗と在庫を共有しているため、実際の在庫はスタッフが確認してご連絡します。";

/** 商品が1つに決まらないとき、ボットに聞き返してもらうための答え */
export function describeCandidates(query: StockQuery, matches: ProductRow[]) {
  return {
    found: false,
    candidates: matches.map(({ id, name, brand }) => ({ id, name, brand })),
    message:
      matches.length === 0
        ? `「${query.product}」に当てはまる商品が見つかりませんでした。商品名か品番を確認してください。`
        : `「${query.product}」に当てはまる商品が${matches.length}点あります。どの商品か確認してください。`,
  };
}

function quantityMessage(name: string, quantity: number): string {
  return quantity > 0
    ? `${name}は、システム上の在庫が${quantity}点あります。`
    : `${name}は、システム上の在庫がありません（0点）。`;
}

export function describeStock(
  product: ProductRow,
  stocks: StockRow[],
  query: StockQuery,
) {
  const colors = [...new Set(stocks.map((stock) => stock.color))];
  const sizes = [...new Set(stocks.map((stock) => stock.size))].sort(
    compareSizes,
  );
  const color = query.color ? matchColor(colors, query.color) : null;
  const size = query.size ? matchSize(sizes, query.size) : null;
  const isColorOffered = !query.color || color !== null;
  const isSizeOffered = !query.size || size !== null;

  const items = stocks
    .filter(() => isColorOffered && isSizeOffered)
    .filter((stock) => color === null || stock.color === color)
    .filter((stock) => size === null || stock.size === size)
    .sort(
      (a, b) =>
        colors.indexOf(a.color) - colors.indexOf(b.color) ||
        compareSizes(a.size, b.size),
    );

  const describe = (): string => {
    const label = `${product.name}（${product.id}）`;
    if (!isColorOffered) {
      return `${label}に「${query.color}」の色はありません。展開している色：${colors.join("、")}`;
    }
    if (!isSizeOffered) {
      return `${label}に「${query.size}」のサイズはありません。展開しているサイズ：${sizes.join("、")}`;
    }
    if (color && size) {
      return quantityMessage(
        `${label}の${color}・${size}`,
        items[0]?.quantity ?? 0,
      );
    }
    // サイズがFREEだけの小物では、サイズを聞かない
    const missing = [
      !color && colors.length > 1 && "色",
      !size && sizes.length > 1 && "サイズ",
    ].filter(Boolean);
    return missing.length > 0
      ? `${label}の在庫の一覧です。${missing.join("と")}がわかれば、1つに絞って確認できます。`
      : `${label}の在庫の一覧です。`;
  };

  return {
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
    color_offered: isColorOffered,
    size_offered: isSizeOffered,
    items,
    message: describe(),
    note: STOCK_NOTE,
  };
}
