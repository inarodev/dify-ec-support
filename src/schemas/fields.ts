import { z } from "zod";
import { type CategoryCode, toCategoryCode } from "@/lib/categories";

/** 省略できる文字列。Difyは空の項目を空文字で送ってくるので、undefinedにそろえる */
export function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || undefined);
}

/** フォームの、空でもよい文字列。DBに合わせて、空ならnullにそろえる */
export function nullableText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `${max}文字以内で入力してください。`)
    .nullish()
    .transform((value) => value || null);
}

/** 分類。コード（order_change）でも日本語の名前でも受け付け、コードにそろえる */
export function categoryCode(
  message: string,
  accept: (code: CategoryCode) => boolean = () => true,
) {
  return z.string().transform((value, ctx) => {
    const code = toCategoryCode(value);
    if (code !== null && accept(code)) return code;
    // continueがないと、ほかの項目のエラー（refine）が確かめられずに抜ける
    ctx.addIssue({ code: "custom", message, continue: true });
    return z.NEVER;
  });
}
