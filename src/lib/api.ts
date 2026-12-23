// Route Handlerで共通に使う処理（認証、JSONの読み取り、エラーの返し方）
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { type CategoryCode, toCategoryCode } from "@/lib/categories";

/**
 * 省略できる文字列の項目。Difyは空の項目を空文字（""）で送ってくることがあるので、
 * 前後の空白を取ったうえで、空ならundefined（指定なし）にそろえる
 */
export function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : undefined));
}

/**
 * 問い合わせの分類の項目。コード（order_change）でも日本語の名前（注文の変更・キャンセル）でも受け付け、コードにそろえる。
 * acceptで、受け付ける分類をさらに絞れる（例：人に引き継ぐ分類だけ）
 */
export function categoryCode(
  message: string,
  accept: (code: CategoryCode) => boolean = () => true,
) {
  return (
    z
      .string()
      .refine((value) => {
        const code = toCategoryCode(value);
        return code !== null && accept(code);
      }, message)
      // refineを通った値なので、toCategoryCodeはnullにならない（!でnullではないと伝える）
      .transform((value) => toCategoryCode(value)!)
  );
}

export function errorResponse(
  status: number,
  error: string,
  details?: unknown,
): Response {
  return Response.json(details === undefined ? { error } : { error, details }, {
    status,
  });
}

/**
 * Difyからのリクエストを、共有シークレット（Authorization: Bearer ...）で確かめる。
 * 正しければnull、だめなら返すべき401のレスポンスを返す。
 */
export async function authorize(request: Request): Promise<Response | null> {
  const secret = getCloudflareContext().env.API_SECRET;
  // シークレットが未設定のときは、すべて拒否する（設定漏れで誰でも使える状態にしない）
  if (!secret) return errorResponse(401, "unauthorized");

  const match = (request.headers.get("authorization") ?? "").match(
    /^Bearer\s+(.+)$/i,
  );
  if (!match || !(await equalsInConstantTime(match[1].trim(), secret))) {
    return errorResponse(401, "unauthorized");
  }
  return null;
}

// 比べるのにかかる時間から中身を推測されないよう、両方をハッシュにしてから全バイトを比べる
async function equalsInConstantTime(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) diff |= bytesA[i] ^ bytesB[i];
  return diff === 0;
}

/** 本文をJSONとして読む。JSONでなければundefined */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/** zodのエラーを、どの項目がなぜだめかの一覧にする */
export function issuesOf(
  error: z.ZodError,
): { field: string; message: string }[] {
  return error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}
