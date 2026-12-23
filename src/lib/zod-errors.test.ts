import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";
import { fieldErrorsOf, issuesOf } from "@/lib/zod-errors";

describe("issuesOf：zodのエラーを項目ごとの一覧にする", () => {
  const errorOf = (schema: z.ZodType, value: unknown): z.ZodError => {
    const result = schema.safeParse(value);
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
    const schema = z.object({ tel: z.string() }).refine(() => false, {
      message: "電話番号の形ではありません",
      path: ["tel"],
    });
    assert.deepEqual(issuesOf(errorOf(schema, { tel: "abc" })), [
      { field: "tel", message: "電話番号の形ではありません" },
    ]);
  });
});

describe("fieldErrorsOf：フォームの入力欄ごとのエラー", () => {
  it("1つの欄にいくつもエラーがあるときは、最初の1つだけにする", () => {
    const schema = z.object({
      user: z.string().min(3, "短い").regex(/^a/, "aで始める"),
      memo: z.string("文字で書く"),
    });
    const { error } = schema.safeParse({ user: "b", memo: 1 });
    assert.ok(error);
    assert.deepEqual(fieldErrorsOf(error), {
      user: "短い",
      memo: "文字で書く",
    });
  });
});
