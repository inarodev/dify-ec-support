import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { z } from "zod";
import {
  authorize,
  errorResponse,
  issuesOf,
  optionalText,
  readJson,
} from "@/lib/api";

describe("optionalText：省略できる文字列の項目", () => {
  const schema = optionalText(5);

  it("前後の空白を取った文字列にする", () => {
    assert.equal(schema.parse("  abc \n"), "abc");
  });

  it("空文字・空白だけ・null・undefinedは、undefined（指定なし）にそろえる", () => {
    for (const value of ["", "   ", null, undefined]) {
      assert.equal(schema.parse(value), undefined, JSON.stringify(value));
    }
  });

  it("文字数の上限は、空白を取ったあとの長さで数える", () => {
    assert.equal(schema.parse("  12345  "), "12345");
    assert.equal(schema.safeParse("123456").success, false);
  });

  it("文字列以外（数値など）は受け付けない", () => {
    assert.equal(schema.safeParse(123).success, false);
    assert.equal(schema.safeParse({}).success, false);
  });

  it("オブジェクトの項目に使うと、項目がなくても通る", () => {
    const body = z.object({ name: z.string(), note: optionalText(10) });
    // 項目がないときは、zodがキーごと省く（{ name: "a" }）。どちらも読むとundefinedになる
    assert.equal(body.parse({ name: "a" }).note, undefined);
    assert.equal(body.parse({ name: "a", note: "" }).note, undefined);
  });
});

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

describe("issuesOf：zodのエラーを項目ごとの一覧にする", () => {
  /** 検証に失敗するはずの値を検証し、zodのエラーを取り出す */
  const errorOf = (schema: z.ZodType, value: unknown): z.ZodError => {
    const result = schema.safeParse(value);
    // assert.failは例外を投げて戻らない（never型）ので、この下ではresultが失敗の型に絞られる
    if (result.success) assert.fail("検証に失敗するはず");
    return result.error;
  };

  it("入れ子の項目は「.」でつなぎ、配列は番号を入れる", () => {
    const schema = z.object({
      contact: z.object({ email: z.string() }),
      items: z.array(z.number()),
    });
    const issues = issuesOf(
      errorOf(schema, { contact: { email: 1 }, items: [1, "2"] }),
    );
    assert.deepEqual(
      issues.map((i) => i.field),
      ["contact.email", "items.1"],
    );
    for (const issue of issues) assert.equal(typeof issue.message, "string");
  });

  it("全体（本文そのもの）のエラーは、項目名が空文字", () => {
    assert.deepEqual(
      issuesOf(errorOf(z.object({}), "text")).map((i) => i.field),
      [""],
    );
  });

  it("refineで付けたメッセージとpathを、そのまま返す", () => {
    const schema = z
      .object({ tel: z.string() })
      .refine(() => false, {
        message: "電話番号の形ではありません",
        path: ["tel"],
      });
    assert.deepEqual(issuesOf(errorOf(schema, { tel: "abc" })), [
      { field: "tel", message: "電話番号の形ではありません" },
    ]);
  });
});

describe("authorize：共有シークレットの確認", () => {
  // getCloudflareContext()は、Workersが用意した環境（env）をglobalThisの決まった場所から読むだけの関数。
  // テストでは、その場所に偽物のenvを置いて、API_SECRETを差し替える（@opennextjs/cloudflareの内部の決まりに頼っている）
  const contextKey = Symbol.for("__cloudflare-context__");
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
