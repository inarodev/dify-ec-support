import type { Priority } from "@/types/inquiry";

/** handoffは、人に引き継ぐことがある分類かどうか */
export const CATEGORIES = {
  faq: { label: "FAQ", handoff: false },
  product: { label: "商品相談", handoff: false },
  shipping_date: { label: "発送日の確認", handoff: false },
  order_change: { label: "注文の変更・キャンセル", handoff: true },
  delivery_trouble: { label: "配送トラブル", handoff: true },
  wrong_or_defective: { label: "誤配送・不良", handoff: true },
  return_exchange: { label: "返品・交換", handoff: true },
  stock: { label: "在庫確認", handoff: true },
  restock: { label: "入荷・予約", handoff: true },
  account: { label: "アカウント・システム", handoff: true },
  complaint: { label: "要望・クレーム", handoff: true },
  other: { label: "その他", handoff: false },
} as const;

export type CategoryCode = keyof typeof CATEGORIES;

// Object.keysの結果はstring[]に広がるので、asで元のキーの型に戻す
export const CATEGORY_CODES = Object.keys(CATEGORIES) as CategoryCode[];

export function isCategoryCode(value: string): value is CategoryCode {
  return Object.hasOwn(CATEGORIES, value);
}

/** コード（order_change）でも日本語の名前でも受け取り、コードにそろえる */
export function toCategoryCode(value: string): CategoryCode | null {
  const text = value.trim();
  if (isCategoryCode(text)) return text;
  return CATEGORY_CODES.find((code) => CATEGORIES[code].label === text) ?? null;
}

export function categoryLabel(code: CategoryCode): string {
  return CATEGORIES[code].label;
}

export function canHandOff(code: CategoryCode): boolean {
  return CATEGORIES[code].handoff;
}

/** 店舗で商品を確かめるため、品番・色・サイズを記録する分類か */
export function hasProduct(code: CategoryCode): boolean {
  return code === "stock" || code === "restock";
}

export function priorityOf(code: CategoryCode): Priority {
  // 誤配送・不良は、お客さんに実害があるため
  return code === "wrong_or_defective" ? "high" : "normal";
}
