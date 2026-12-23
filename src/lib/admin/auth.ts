// 管理画面のログイン状態（署名付きのクッキー）。ページとサーバーアクションの最初で、必ずrequireStaff()を呼ぶ。
// Next.jsのガイド（Data Access Layer）にならい、ログインの確認はデータを扱う側で毎回行う
import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  deriveSessionKey,
  signSession,
  verifySession,
} from "@/lib/session-token";

const COOKIE = "staff_session";
const SESSION_HOURS = 8;

async function sessionKey(): Promise<CryptoKey | null> {
  const secret = getCloudflareContext().env.API_SECRET;
  // シークレットが未設定なら、誰もログインできないようにする（設定漏れで誰でも入れる状態にしない）
  return secret ? deriveSessionKey(secret) : null;
}

/** ログインできたら、クッキーを発行する。シークレットが未設定ならfalse */
export async function createSession(user: string): Promise<boolean> {
  const key = await sessionKey();
  if (!key) return false;
  const expires = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  (await cookies()).set(
    COOKIE,
    await signSession(key, { user, exp: expires.getTime() }),
    {
      httpOnly: true, // ブラウザのJavaScriptから読めないようにする
      secure: process.env.NODE_ENV === "production", // 本番はhttpsだけで送る（手元のhttp://localhostでも使えるように分ける）
      sameSite: "lax",
      path: "/admin",
      expires,
    },
  );
  return true;
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

/** ログインしていればユーザー名、していなければnull。1回の表示の中では、結果を使い回す（cache） */
export const currentStaff = cache(async (): Promise<string | null> => {
  // 先にクッキーを読む。cookies()を使うページは、ビルド時に作り置きされず、アクセスのたびに作られる
  // （作り置きの最中にはCloudflareの設定を読めないため、順番が逆だとビルドが失敗する）
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const key = await sessionKey();
  if (!key) return null;
  const session = await verifySession(key, token, Date.now());
  return session?.user ?? null;
});

/** ログインしていなければ、ログイン画面へ移る */
export async function requireStaff(): Promise<string> {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}
