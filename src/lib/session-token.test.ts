import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  deriveSessionKey,
  signSession,
  verifySession,
} from "@/lib/session-token";

describe("ログインのクッキー（署名付き）", async () => {
  const key = await deriveSessionKey("test-secret");
  const now = Date.parse("2026-12-15T01:00:00Z");

  it("作ったものは確かめられる", async () => {
    const token = await signSession(key, { user: "staff", exp: now + 1000 });
    assert.deepEqual(await verifySession(key, token, now), {
      user: "staff",
      exp: now + 1000,
    });
  });

  it("期限が切れたら無効", async () => {
    const token = await signSession(key, { user: "staff", exp: now });
    assert.equal(await verifySession(key, token, now), null);
  });

  it("中身を書き換えたら無効", async () => {
    const token = await signSession(key, { user: "staff", exp: now + 1000 });
    const [, signature] = token.split(".");
    const forged = btoa(
      JSON.stringify({ user: "admin", exp: now + 99999 }),
    ).replace(/=+$/, "");
    assert.equal(await verifySession(key, `${forged}.${signature}`, now), null);
  });

  it("別のシークレットの鍵では無効", async () => {
    const token = await signSession(key, { user: "staff", exp: now + 1000 });
    assert.equal(
      await verifySession(await deriveSessionKey("other-secret"), token, now),
      null,
    );
  });

  it("空や形の違う文字列は無効", async () => {
    for (const token of [undefined, "", "abc", "a.b.c", "!!!.???"]) {
      assert.equal(await verifySession(key, token, now), null, String(token));
    }
  });
});
