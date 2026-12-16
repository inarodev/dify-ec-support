// 問い合わせの分類。DBには英字のコードで保存し、画面やSlackには日本語の名前を出す
// 何もimportしない（Node.jsで直接動くscripts/seed-dummy.tsからも読み込まれるため）
// handoff：人に引き継ぐことがある分類かどうか（問い合わせ登録APIで受け付ける分類）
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

// keyof typeofで、上のオブジェクトのキー（"faq" | "product" | ...）を型として取り出す
export type CategoryCode = keyof typeof CATEGORIES;

/** コード（order_change）でも日本語の名前（注文の変更・キャンセル）でも受け取り、コードにそろえる */
export function toCategoryCode(value: string): CategoryCode | null {
  const v = value.trim();
  if (Object.hasOwn(CATEGORIES, v)) return v as CategoryCode;
  for (const [code, category] of Object.entries(CATEGORIES)) {
    if (category.label === v) return code as CategoryCode;
  }
  return null;
}

export function categoryLabel(code: CategoryCode): string {
  return CATEGORIES[code].label;
}

export function canHandOff(code: CategoryCode): boolean {
  return CATEGORIES[code].handoff;
}

/** 商品（品番・色・サイズ）を記録する分類か。在庫確認と入荷・予約は、店舗で商品を確かめるため */
export function hasProduct(code: CategoryCode): boolean {
  return code === "stock" || code === "restock";
}

export type Priority = "high" | "normal";

/** 誤配送・不良はお客さんに実害があるため、優先度を高くする */
export function priorityOf(code: CategoryCode): Priority {
  return code === "wrong_or_defective" ? "high" : "normal";
}
