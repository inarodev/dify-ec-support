// 管理画面のログイン状態を入れるクッキーの中身（署名付きの文字列）を作る・確かめる。
// Next.jsの機能は使わず、Web Crypto（ブラウザ・Workers・Node.jsで共通）だけで書く（Node.jsのテストから読み込めるようにするため）。
//
// 形：「中身をbase64urlにしたもの.署名をbase64urlにしたもの」
// 中身は{ user, exp }。expは有効期限（ミリ秒）。署名はHMAC-SHA256で、鍵がないと作れない。

export type SessionPayload = { user: string; exp: number };

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
    // Web Cryptoに渡せる型（ArrayBufferを持つUint8Array）で作る
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/**
 * 署名の鍵を、共有シークレットから用途を分けて作る。
 * APIの共有シークレットをそのまま使わず、「管理画面のログイン用」という文字列とまぜてから鍵にする
 * （同じシークレットから、用途ごとに別の鍵を作るため。新しいシークレットを増やさずに済む）
 */
export async function deriveSessionKey(secret: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const raw = await crypto.subtle.sign(
    "HMAC",
    base,
    encoder.encode("dify-ec-support admin session v1"),
  );
  return crypto.subtle.importKey(
    "raw",
    raw,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signSession(
  key: CryptoKey,
  payload: SessionPayload,
): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(body)),
  );
  return `${body}.${toBase64Url(signature)}`;
}

/** 署名が正しく、期限が切れていなければ中身を返す。だめならnull */
export async function verifySession(
  key: CryptoKey,
  token: string | undefined,
  now: number,
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [body, signatureText, extra] = token.split(".");
  if (!body || !signatureText || extra !== undefined) return null;

  const signature = fromBase64Url(signatureText);
  // verifyは、かかる時間から署名を推測されないように比べてくれる
  if (
    !signature ||
    !(await crypto.subtle.verify("HMAC", key, signature, encoder.encode(body)))
  )
    return null;

  const json = fromBase64Url(body);
  if (!json) return null;
  try {
    const payload = JSON.parse(
      new TextDecoder().decode(json),
    ) as Partial<SessionPayload>;
    if (
      typeof payload.user !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= now
    )
      return null;
    return { user: payload.user, exp: payload.exp };
  } catch {
    return null;
  }
}
