import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { brandName, brands, products, sizeRange, yen } from "@/lib/catalog";

describe("sizeRange：サイズの範囲の表示", () => {
  it("2つ以上なら「最初〜最後」", () => {
    assert.equal(sizeRange(["S", "M", "L", "XL"]), "S〜XL");
    assert.equal(sizeRange(["1", "2", "3"]), "1〜3");
    assert.equal(sizeRange(["XS", "S"]), "XS〜S");
  });

  it("1つだけならそのまま", () => {
    assert.equal(sizeRange(["FREE"]), "FREE");
    assert.equal(sizeRange(["M"]), "M");
  });

  it("商品データのすべての商品で、範囲の文字列が作れる（サイズが空の商品がない）", () => {
    for (const p of products) {
      assert.ok(p.sizes.length > 0, `${p.id}のサイズが空`);
      assert.equal(typeof sizeRange(p.sizes), "string", p.id);
    }
  });
});

describe("yen：価格の表示", () => {
  it("3桁ごとにカンマを入れ、「円」を付ける", () => {
    assert.equal(yen(7700), "7,700円");
    assert.equal(yen(12100), "12,100円");
    assert.equal(yen(1234567), "1,234,567円");
  });

  it("3桁以下と0はカンマなし", () => {
    assert.equal(yen(990), "990円");
    assert.equal(yen(0), "0円");
  });
});

describe("brandName：ブランドのIDから名前", () => {
  it("IDに合うブランドの名前を返す", () => {
    assert.equal(brandName("PF"), "PLAINFOLD");
    assert.equal(brandName("LW"), "LOFTWIDE");
    assert.equal(brandName("PT"), "PETALUNE");
    assert.equal(brandName("RW"), "RIVETWOOD");
  });

  it("知らないIDは空文字（大文字小文字も区別する）", () => {
    assert.equal(brandName("XX"), "");
    assert.equal(brandName(""), "");
    assert.equal(brandName("pf"), "");
  });

  it("商品データのすべての商品に、ブランドの名前がある", () => {
    for (const p of products) assert.notEqual(brandName(p.brandId), "", p.id);
  });

  it("ブランドのIDに重複がない", () => {
    const ids = brands.map((b) => b.id);
    assert.equal(new Set(ids).size, ids.length);
  });
});
