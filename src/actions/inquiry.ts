"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { currentStaff } from "@/lib/auth";
import { hasProduct } from "@/lib/categories";
import { updateInquiry } from "@/lib/inquiry-store";
import { fieldErrorsOf } from "@/lib/zod-errors";
import { getInquiry } from "@/queries/inquiry";
import { inquiryIdSchema, inquiryRecordSchema } from "@/schemas/inquiry";
import type { ActionState } from "@/types/action-state";

export async function saveInquiryAction(
  id: string,
  formData: FormData,
): Promise<ActionState> {
  // ログイン画面へ移すと書きかけのメモが消えるので、移さずに知らせる
  if (!(await currentStaff())) {
    return {
      status: "error",
      message:
        "ログインの期限が切れました。別のタブでログインしてから、もう一度保存してください。",
    };
  }

  const parsed = inquiryRecordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const parsedId = inquiryIdSchema.safeParse(id);
  const inquiry = parsedId.success ? await getInquiry(parsedId.data) : null;
  if (!inquiry) {
    return {
      status: "error",
      message: "この問い合わせは見つかりません。一覧から開き直してください。",
    };
  }

  const record = parsed.data;
  const isOnHold = record.status === "on_hold";
  await updateInquiry(getCloudflareContext().env.DB, inquiry.id, {
    ...record,
    hold_reason: isOnHold ? record.hold_reason : null,
    hold_note:
      isOnHold && record.hold_reason === "other" ? record.hold_note : null,
    stock_result: hasProduct(inquiry.category) ? record.stock_result : null,
  });

  revalidatePath("/admin/inquiries");
  revalidatePath(`/admin/inquiries/${inquiry.id}`);
  return { status: "success" };
}
