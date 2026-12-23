import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export function errorResponse(
  status: number,
  error: string,
  details?: unknown,
): Response {
  return Response.json(details === undefined ? { error } : { error, details }, {
    status,
  });
}

/** Difyからのリクエストを共有シークレットで確かめる。だめなら、返すべき401を返す */
export async function authorize(request: Request): Promise<Response | null> {
  const secret = getCloudflareContext().env.API_SECRET;
  // 設定漏れで誰でも使える状態にしないため、未設定ならすべて拒否する
  if (!secret) return errorResponse(401, "unauthorized");

  const header = request.headers.get("authorization") ?? "";
  const token = header.match(/^Bearer\s+(.+)$/i)?.[1].trim();
  if (!token || !(await equalsInConstantTime(token, secret))) {
    return errorResponse(401, "unauthorized");
  }
  return null;
}

// かかる時間から中身を推測されないよう、両方をハッシュにしてから全バイトを比べる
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

/** JSONでなければundefined */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
