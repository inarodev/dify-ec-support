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
  return secret ? deriveSessionKey(secret) : null;
}

/** シークレットが未設定でログインできないときはfalse */
export async function createSession(user: string): Promise<boolean> {
  const key = await sessionKey();
  if (!key) return false;
  const expires = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  const token = await signSession(key, { user, exp: expires.getTime() });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    // 手元のhttp://localhostでもログインできるように、本番だけhttpsに限る
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    expires,
  });
  return true;
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

/** ログイン中のユーザー名。ログインしていなければnull */
export const currentStaff = cache(async (): Promise<string | null> => {
  // 先にcookies()を呼ぶ。ビルド中はCloudflareの設定を読めないので、順番が逆だとビルドが失敗する
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const key = await sessionKey();
  if (!key) return null;
  const session = await verifySession(key, token, Date.now());
  return session?.user ?? null;
});

export async function requireStaff(): Promise<string> {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}
