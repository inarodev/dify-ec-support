// 実行：npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { compareSizes, findProducts, matchColor, matchSize } from "./product-match.ts";

// data/products.jsonから、DBのproductsテーブルと同じ形の一覧を作る
type Catalog = {
  brands: { id: string; name: string }[];
  products: { id: string; brandId: string; name: string; itemType: string }[];
};
const catalog = JSON.parse(readFileSync(join(import.meta.dirname, "../../data/products.json"), "utf8")) as Catalog;
const brandName = new Map(catalog.brands.map((b) => [b.id, b.name]));
const products = catalog.products.map((p) => ({
  id: p.id,
  name: p.name,
  brand: brandName.get(p.brandId)!,
  item_type: p.itemType,
}));

const ids = (query: string) => findProducts(products, query).map((p) => p.id);

describe("商品を探す", () => {
  it("品番（全角・小文字でも）", () => {
    assert.deepEqual(ids("PF-001"), ["PF-001"]);
    assert.deepEqual(ids("ｐｆ－００１"), ["PF-001"]);
  });

  it("Z-4：文の中の品番", () => {
    assert.deepEqual(ids("RW-005のブラック"), ["RW-005"]);
  });

  it("商品名（空白のあり・なし）", () => {
    assert.deepEqual(ids("スビンコットン クルーネックTシャツ"), ["PF-001"]);
    assert.deepEqual(ids("ステンカラーコート"), ["PF-005"]);
  });

  it("Z-1：ブランドと商品名の一部", () => {
    assert.deepEqual(ids("PLAINFOLDのクルーネックTシャツ"), ["PF-001"]);
  });

  it("Z-2：ブランドと短い言い方", () => {
    assert.deepEqual(ids("LOFTWIDEの中綿ブルゾン"), ["LW-004"]);
  });

  it("ブランドと種類だけ", () => {
    assert.deepEqual(ids("PLAINFOLDのパンツ"), ["PF-004"]);
  });

  it("P-3：「Tシャツ」だけだと3点の候補", () => {
    assert.deepEqual(ids("Tシャツ").sort(), ["LW-001", "PF-001", "PT-001"]);
  });

  it("当てはまらないものは0件", () => {
    assert.deepEqual(ids("スニーカー"), []);
  });
});

describe("色とサイズ", () => {
  it("よくある言い方を商品データの色に直す", () => {
    assert.equal(matchColor(["ホワイト", "ブラック", "ネイビー"], "黒"), "ブラック");
    assert.equal(matchColor(["ホワイト", "ブラック", "ネイビー"], "ブラック系"), "ブラック");
    assert.equal(matchColor(["レッドチェック", "グリーンチェック"], "赤"), "レッドチェック");
  });

  it("Z-5：展開していない色はnull", () => {
    assert.equal(matchColor(["ブラウン", "ブラック", "エクリュ"], "ネイビー"), null);
  });

  it("サイズは全角・小文字・「サイズ」付きでも合わせる", () => {
    assert.equal(matchSize(["S", "M", "L", "XL"], "ｍ"), "M");
    assert.equal(matchSize(["S", "M", "L", "XL"], "Lサイズ"), "L");
    assert.equal(matchSize(["1", "2", "3"], "サイズ2"), "2");
    assert.equal(matchSize(["S", "M", "L", "XL"], "size L"), "L");
    assert.equal(matchSize(["1", "2", "3"], "２"), "2");
    assert.equal(matchSize(["FREE"], "フリー"), "FREE");
    assert.equal(matchSize(["S", "M", "L", "XL"], "XXL"), null);
    // 展開していないサイズを、文字の一部が同じ別のサイズと取り違えない
    assert.equal(matchSize(["S", "M", "L", "XL"], "XS"), null);
    assert.equal(matchSize(["S", "M", "L"], "XL"), null);
  });

  it("サイズを小さい順に並べる", () => {
    assert.deepEqual(["XL", "M", "XS", "L", "S"].sort(compareSizes), ["XS", "S", "M", "L", "XL"]);
  });
});
