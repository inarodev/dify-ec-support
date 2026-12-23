import { z } from "zod";
import { canHandOff } from "@/lib/categories";
import {
  CONTACT_METHODS,
  CONTACT_RECORDS,
  HOLD_REASONS,
  INQUIRY_FILTERS,
  STATUSES,
  STOCK_RESULTS,
} from "@/lib/inquiry-status";
import { keysOf, labelToKey } from "@/lib/options";
import { categoryCode, nullableText, optionalText } from "@/schemas/fields";

export const inquiryIdSchema = z.string().regex(/^Q-\d{6}-\d{3,}$/);

export const inquiryFilterSchema = z
  .enum(keysOf(INQUIRY_FILTERS))
  .default("active");

function isPhoneNumber(value: string): boolean {
  if (!/^[0-9０-９+\-－() ]+$/.test(value)) return false;
  const digits = value.normalize("NFKC").replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

function toStockNumber(value: unknown): unknown {
  if (value === "" || value === null) return undefined;
  return typeof value === "string" ? Number(value) : value;
}

/** Difyから届く、新しい問い合わせ */
export const newInquirySchema = z
  .object({
    conversation_id: optionalText(200),
    category: categoryCode("人に引き継ぐ分類ではありません", canHandOff),
    summary: z.string().trim().min(1).max(1000),
    order_number: optionalText(50),
    customer_name: z.string().trim().min(1).max(100),
    contact_method: z.preprocess(
      (value) => labelToKey(CONTACT_METHODS, value),
      z.enum(keysOf(CONTACT_METHODS)),
    ),
    contact_value: z.string().trim().min(1).max(200),
    preferred_time: optionalText(100),
    product_id: optionalText(20),
    color: optionalText(30),
    size: optionalText(10),
    system_stock: z.preprocess(
      toStockNumber,
      z.number().int().min(0).optional(),
    ),
  })
  .refine(
    ({ contact_method, contact_value }) =>
      contact_method !== "email" || z.email().safeParse(contact_value).success,
    { message: "メールアドレスの形ではありません", path: ["contact_value"] },
  )
  .refine(
    ({ contact_method, contact_value }) =>
      contact_method !== "phone" || isPhoneNumber(contact_value),
    { message: "電話番号の形ではありません", path: ["contact_value"] },
  );

export type NewInquiry = z.infer<typeof newInquirySchema>;

/** 選んでいないラジオボタンやセレクトは空文字で届くので、nullにそろえる */
function optionalChoice<K extends string>(options: Record<K, string>) {
  return z.preprocess(
    (value) => value || null,
    z.enum(keysOf(options)).nullable(),
  );
}

/** 管理画面で、スタッフが書く対応の記録 */
export const inquiryRecordSchema = z
  .object({
    status: z.enum(keysOf(STATUSES), "ステータスを選んでください。"),
    hold_reason: optionalChoice(HOLD_REASONS),
    hold_note: nullableText(200),
    contact_record: optionalChoice(CONTACT_RECORDS),
    stock_result: optionalChoice(STOCK_RESULTS),
    staff_memo: nullableText(1000),
  })
  .refine((record) => record.status !== "on_hold" || record.hold_reason, {
    message: "保留にするときは、保留の理由を選んでください。",
    path: ["hold_reason"],
  })
  .refine(
    (record) =>
      record.status !== "on_hold" ||
      record.hold_reason !== "other" ||
      record.hold_note,
    {
      message: "保留の理由が「その他」のときは、理由のメモを書いてください。",
      path: ["hold_note"],
    },
  );

export type InquiryRecord = z.infer<typeof inquiryRecordSchema>;
