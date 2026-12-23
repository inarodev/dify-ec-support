import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { products } from "@/lib/catalog";
import { isDark, swatchBackground, swatchFill } from "@/lib/swatches";

const UNKNOWN_GRAY = "#c9cdd3"; // 知らない色のときの灰色
const HEX6 = /^#[0-9a-f]{6}$/;

// 商品データ（src/data/products.json）に出てくる色の名前（重複なし）
const productColors = [...new Set(products.flatMap((p) => p.colors))];

describe("swatchFill：イラストを塗る色", () => {
  it("単色は、地の色だけを返す（checkのキーはない）", () => {
    assert.deepEqual(swatchFill("ネイビー"), { base: "#263453" });
    assert.deepEqual(swatchFill("ホワイト"), { base: "#fbfbf8" });
  });

  it("チェック柄は、地の色と格子の色の2つを返す", () => {
    assert.deepEqual(swatchFill("レッドチェック"), {
      base: "#a8322b",
      check: "#2a2526",
    });
    assert.deepEqual(swatchFill("グリーンチェック"), {
      base: "#3e5a3f",
      check: "#23292a",
    });
  });

  it("知らない色は灰色にする", () => {
    assert.deepEqual(swatchFill("ゴールド"), { base: UNKNOWN_GRAY });
    assert.deepEqual(swatchFill(""), { base: UNKNOWN_GRAY });
  });

  it("商品データのすべての色に、見本の色が用意されている（灰色にならない）", () => {
    const missing = productColors.filter(
      (color) => swatchFill(color).base === UNKNOWN_GRAY,
    );
    assert.deepEqual(missing, []);
    for (const color of productColors)
      assert.match(swatchFill(color).base, HEX6, color);
  });
});

describe("isDark：暗い色か（明るさ＝0.299R＋0.587G＋0.114Bが110未満）", () => {
  it("黒は暗く、白は明るい", () => {
    assert.equal(isDark("#000000"), true);
    assert.equal(isDark("#ffffff"), false);
  });

  it("境い目：明るさ109は暗い、110は明るい", () => {
    assert.equal(isDark("#6d6d6d"), true); // 灰色はR=G=Bなので、明るさ = 109
    assert.equal(isDark("#6e6e6e"), false); // 明るさ = 110
  });

  it("緑が明るさに一番効く（同じ値でも、緑は明るく、青は暗い）", () => {
    assert.equal(isDark("#00c000"), false); // 0.587 × 192 ≒ 113
    assert.equal(isDark("#0000ff"), true); // 0.114 × 255 ≒ 29
    assert.equal(isDark("#ff0000"), true); // 0.299 × 255 ≒ 76
  });

  it("商品の色：ブラック・ネイビー・チャコールグレーは暗く、ホワイト・ベージュ・サックスブルーは明るい", () => {
    for (const color of ["ブラック", "ネイビー", "チャコールグレー"]) {
      assert.equal(isDark(swatchFill(color).base), true, color);
    }
    for (const color of ["ホワイト", "ベージュ", "サックスブルー"]) {
      assert.equal(isDark(swatchFill(color).base), false, color);
    }
  });
});

describe("swatchBackground：CSSのbackgroundの値", () => {
  it("単色は、イラストと同じ色のコードをそのまま返す", () => {
    for (const color of productColors.filter((c) => !swatchFill(c).check)) {
      assert.equal(swatchBackground(color), swatchFill(color).base, color);
    }
  });

  it("知らない色は灰色", () => {
    assert.equal(swatchBackground("ゴールド"), UNKNOWN_GRAY);
  });

  it("チェック柄は、縦横の縞（半透明の格子の色）を地の色の上に重ねる", () => {
    const value = swatchBackground("レッドチェック");
    // 格子の色に99（不透明度60%）を付けた8桁の色で、0deg（横の縞）と90deg（縦の縞）の2本
    assert.equal(value.match(/repeating-linear-gradient\(/g)?.length, 2);
    assert.match(
      value,
      /^repeating-linear-gradient\(0deg, #2a252699 0 3px, transparent 3px 8px\), /,
    );
    assert.match(
      value,
      /, repeating-linear-gradient\(90deg, #2a252699 0 3px, transparent 3px 8px\), /,
    );
    // 地の色は、いちばん下（最後）に置く
    assert.ok(value.endsWith(", #a8322b"));
  });
});
