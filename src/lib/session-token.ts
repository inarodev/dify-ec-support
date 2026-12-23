import "server-only";
import { type SessionPayload, sessionSchema } from "@/schemas/auth";

// クッキーに入れる文字列は「中身.署名」（どちらもbase64url）。署名はHMAC-SHA256

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

function parsePayload(bytes: Uint8Array): SessionPayload | null {
  try {
    const json: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return sessionSchema.safeParse(json).data ?? null;
  } catch {
    return null;
  }
}

/** 新しいシークレットを増やさずに済むよう、APIの共有シークレットからログイン用の鍵を作る */
export async function deriveSessionKey(secret: string): Promise<CryptoKey> {
  const hmac = { name: "HMAC", hash: "SHA-256" };
  const base = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    hmac,
    false,
    ["sign"],
  );
  const raw = await crypto.subtle.sign(
    "HMAC",
    base,
    encoder.encode("dify-ec-support admin session v1"),
  );
  return crypto.subtle.importKey("raw", raw, hmac, false, ["sign", "verify"]);
}

export async function signSession(
  key: CryptoKey,
  payload: SessionPayload,
): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

/** 署名が正しく、期限が切れていなければ中身を返す */
export async function verifySession(
  key: CryptoKey,
  token: string | undefined,
  now: number,
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [body, signatureText, extra] = token.split(".");
  if (!body || !signatureText || extra !== undefined) return null;

  const signature = fromBase64Url(signatureText);
  const isValid =
    signature !== null &&
    (await crypto.subtle.verify("HMAC", key, signature, encoder.encode(body)));
  if (!isValid) return null;

  const bytes = fromBase64Url(body);
  const payload = bytes && parsePayload(bytes);
  return payload && payload.exp > now ? payload : null;
}
