import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { authorize, errorResponse, readJson } from "@/lib/api";

describe("errorResponse：エラーのレスポンス", () => {
  it("指定したステータスで、{ error } のJSONを返す", async () => {
    const res = errorResponse(404, "not_found");
    assert.equal(res.status, 404);
    assert.match(res.headers.get("content-type") ?? "", /^application\/json/);
    assert.deepEqual(await res.json(), { error: "not_found" });
  });

  it("detailsを渡したときだけ、detailsも入れる", async () => {
    const details = [{ field: "summary", message: "必須です" }];
    assert.deepEqual(
      await errorResponse(400, "invalid_request", details).json(),
      {
        error: "invalid_request",
        details,
      },
    );
    // nullは「値がある」扱い（undefinedだけを省く）
    assert.deepEqual(await errorResponse(400, "x", null).json(), {
      error: "x",
      details: null,
    });
  });
});

describe("readJson：本文をJSONとして読む", () => {
  const post = (body: string) =>
    new Request("https://example.com/api", { method: "POST", body });

  it("JSONなら中身を返す", async () => {
    assert.deepEqual(await readJson(post('{"a":1,"b":["x"]}')), {
      a: 1,
      b: ["x"],
    });
    assert.equal(await readJson(post("null")), null);
  });

  it("JSONでない・空の本文はundefined（例外にしない）", async () => {
    assert.equal(await readJson(post("{a:1}")), undefined);
    assert.equal(await readJson(post("")), undefined);
    assert.equal(
      await readJson(new Request("https://example.com/api")),
      undefined,
    ); // 本文なし（GET）
  });
});

describe("authorize：共有シークレットの確認", () => {
  // getCloudflareContext()が環境を読む場所に、偽物のenvを置く（@opennextjs/cloudflareの内部の決まりに頼っている）
  const contextKey = Symbol.for("__cloudflare-context__");
  // globalThisの型にはシンボルのキーがないので、asで付ける
  const globals = globalThis as unknown as Record<symbol, unknown>;
  const setSecret = (secret: string | undefined) => {
    globals[contextKey] = {
      env: { API_SECRET: secret },
      cf: undefined,
      ctx: undefined,
    };
  };
  const request = (authorization?: string) =>
    new Request("https://example.com/api/inquiries", {
      method: "POST",
      headers: authorization === undefined ? {} : { authorization },
    });
  const assertUnauthorized = async (res: Response | null) => {
    assert.ok(res, "401のレスポンスを返すはず");
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: "unauthorized" });
  };

  beforeEach(() => setSecret("test-secret-123"));
  afterEach(() => {
    delete globals[contextKey];
  });

  it("正しいBearerトークンならnull（通す）", async () => {
    assert.equal(await authorize(request("Bearer test-secret-123")), null);
  });

  it("「Bearer」の大文字小文字と、前後の空白は問わない", async () => {
    assert.equal(await authorize(request("bearer test-secret-123")), null);
    assert.equal(await authorize(request("BEARER   test-secret-123  ")), null);
  });

  it("ヘッダーがない・形が違う・値が違うときは401", async () => {
    await assertUnauthorized(await authorize(request()));
    await assertUnauthorized(await authorize(request("")));
    await assertUnauthorized(await authorize(request("test-secret-123"))); // Bearerがない
    await assertUnauthorized(await authorize(request("Basic test-secret-123")));
    await assertUnauthorized(await authorize(request("Bearer ")));
    await assertUnauthorized(await authorize(request("Bearer wrong-secret")));
  });

  it("一部だけ合っている値（前方一致・後ろに余分）は401", async () => {
    await assertUnauthorized(await authorize(request("Bearer test-secret")));
    await assertUnauthorized(
      await authorize(request("Bearer test-secret-1234")),
    );
    await assertUnauthorized(
      await authorize(request("Bearer TEST-SECRET-123")),
    ); // 値は大文字小文字を区別する
  });

  it("サーバーにシークレットが設定されていないときは、どんなトークンでも401", async () => {
    for (const secret of [undefined, ""]) {
      setSecret(secret);
      await assertUnauthorized(await authorize(request("Bearer ")));
      await assertUnauthorized(await authorize(request("Bearer undefined")));
      await assertUnauthorized(
        await authorize(request("Bearer test-secret-123")),
      );
    }
  });
});
