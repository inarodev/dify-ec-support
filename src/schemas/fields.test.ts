import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";
import { optionalText } from "@/schemas/fields";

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
