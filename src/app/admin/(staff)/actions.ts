"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteSession, requireStaff } from "@/lib/admin/auth";
import { getInquiry, updateInquiry } from "@/lib/admin/inquiry-store";
import { hasProduct } from "@/lib/categories";
import {
  CONTACT_RECORDS,
  HOLD_REASONS,
  STATUSES,
  STOCK_RESULTS,
} from "@/lib/inquiry-status";

export async function logout() {
  await deleteSession();
  redirect("/admin/login");
}

export type SaveState = { ok?: boolean; error?: string };

// z.enumは、選べる値の一覧から作る（Object.keysの結果は型がstring[]になるので、型を付け直す）
const keysOf = <T extends Record<string, string>>(o: T) =>
  Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
// 選ばれていないときはフォームから""が来るので、nullにそろえる
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" || v == null ? null : v), schema.nullable());

const Form = z
  .object({
    status: z.enum(keysOf(STATUSES)),
    hold_reason: optional(z.enum(keysOf(HOLD_REASONS))),
    hold_note: optional(z.string().trim().max(200)),
    contact_record: optional(z.enum(keysOf(CONTACT_RECORDS))),
    stock_result: optional(z.enum(keysOf(STOCK_RESULTS))),
    staff_memo: optional(z.string().trim().max(1000)),
  })
  .refine(
    (f) => f.status !== "on_hold" || f.hold_reason !== null,
    "保留にするときは、保留の理由を選んでください。",
  )
  .refine(
    (f) =>
      f.status !== "on_hold" ||
      f.hold_reason !== "other" ||
      f.hold_note !== null,
    "保留の理由が「その他」のときは、理由のメモを書いてください。",
  );

/** 対応の記録を保存する。idは.bind()で先に渡す */
export async function saveInquiry(
  id: string,
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireStaff();
  const inquiry = await getInquiry(id);
  if (!inquiry)
    return {
      error: "この問い合わせは見つかりません。一覧から開き直してください。",
    };

  const parsed = Form.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "入力を確かめてください。",
    };
  const f = parsed.data;

  const onHold = f.status === "on_hold";
  const withStock = hasProduct(inquiry.category);
  await updateInquiry(id, {
    status: f.status,
    // 保留でなくなったら、保留の理由は消す
    hold_reason: onHold ? f.hold_reason : null,
    hold_note: onHold && f.hold_reason === "other" ? f.hold_note : null,
    contact_record: f.contact_record,
    stock_result: withStock ? f.stock_result : null,
    staff_memo: f.staff_memo,
  });

  revalidatePath("/admin/inquiries");
  revalidatePath(`/admin/inquiries/${id}`);
  return { ok: true };
}
