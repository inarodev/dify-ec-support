// 在庫確認API（GET /api/stock）の結合テスト
// 期待値の根拠：docs/api.md、data/products.json、db/seed/products.sql（在庫数）
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertBadRequest, getApi } from "@/tests/api/helpers";

type Item = { color: string; size: string; quantity: number };
type Found = {
  found: true;
  product: { id: string; name: string; brand: string; price: number };
  colors: string[];
  sizes: string[];
  requested: { color: string | null; size: string | null };
  color_offered: boolean;
  size_offered: boolean;
  items: Item[];
  message: string;
  note: string;
};
type NotFound = {
  found: false;
  candidates: { id: string; name: string; brand: string }[];
  message: string;
};

const stock = (params: Record<string, string>) =>
  getApi<Found | NotFound>("/api/stock", params);

/** 商品が1つに決まったことを確かめて、型をFoundに絞る */
function assertFound(
  body: Found | NotFound,
  id: string,
): asserts body is Found {
  assert.equal(
    body.found,
    true,
    `商品が1つに決まっていません：${JSON.stringify(body)}`,
  );
  assert.equal((body as Found).product.id, id);
}

/** 並び順は仕様にないので、色・サイズの順に並べ替えてから比べる */
const sortItems = (items: Item[]) =>
  [...items].sort((a, b) =>
    `${a.color}/${a.size}`.localeCompare(`${b.color}/${b.size}`),
  );

const NOTE =
  "システム上の在庫数です。実店舗と在庫を共有しているため、実際の在庫はスタッフが確認してご連絡します。";

// PF-001の在庫（db/seed/products.sql）
const PF001_ITEMS: Item[] = [
  { color: "ホワイト", size: "S", quantity: 5 },
  { color: "ホワイト", size: "M", quantity: 8 },
  { color: "ホワイト", size: "L", quantity: 6 },
  { color: "ホワイト", size: "XL", quantity: 3 },
  { color: "ブラック", size: "S", quantity: 4 },
  { color: "ブラック", size: "M", quantity: 0 },
  { color: "ブラック", size: "L", quantity: 5 },
  { color: "ブラック", size: "XL", quantity: 2 },
  { color: "ネイビー", size: "S", quantity: 3 },
  { color: "ネイビー", size: "M", quantity: 6 },
  { color: "ネイビー", size: "L", quantity: 4 },
  { color: "ネイビー", size: "XL", quantity: 0 },
];

describe("在庫：商品・色・サイズが1つに決まる", () => {
  it("docs/api.mdの例（PF-001のブラック・M）と同じ本文が返る", async () => {
    const { status, body } = await stock({
      product: "PF-001",
      color: "ブラック",
      size: "M",
    });
    assert.equal(status, 200);
    assert.deepEqual(body, {
      found: true,
      product: {
        id: "PF-001",
        name: "スビンコットン クルーネックTシャツ",
        brand: "PLAINFOLD",
        price: 7700,
      },
      colors: ["ホワイト", "ブラック", "ネイビー"],
      sizes: ["S", "M", "L", "XL"],
      requested: { color: "ブラック", size: "M" },
      color_offered: true,
      size_offered: true,
      items: [{ color: "ブラック", size: "M", quantity: 0 }],
      message:
        "スビンコットン クルーネックTシャツ（PF-001）のブラック・Mは、システム上の在庫がありません（0点）。",
      note: NOTE,
    });
  });

  it("在庫があるときは、在庫数がシードどおり（PF-001のホワイト・Mは8点）", async () => {
    const { status, body } = await stock({
      product: "PF-001",
      color: "ホワイト",
      size: "M",
    });
    assert.equal(status, 200);
    assertFound(body, "PF-001");
    assert.deepEqual(body.items, [
      { color: "ホワイト", size: "M", quantity: 8 },
    ]);
    assert.ok(
      body.message.includes("8"),
      `在庫数がmessageにありません：${body.message}`,
    );
  });

  it("サイズが1・2・3のブランド（LW-001のブラック・3は0点）", async () => {
    const { body } = await stock({
      product: "LW-001",
      color: "ブラック",
      size: "3",
    });
    assertFound(body, "LW-001");
    assert.deepEqual(body.sizes, ["1", "2", "3"]);
    assert.deepEqual(body.items, [
      { color: "ブラック", size: "3", quantity: 0 },
    ]);
  });
});

describe("在庫：お客さんの言い方を受け付ける", () => {
  it("「PLAINFOLDのクルーネックTシャツ」のような言い方でPF-001に決まる", async () => {
    const { body } = await stock({ product: "PLAINFOLDのクルーネックTシャツ" });
    assertFound(body, "PF-001");
  });

  it("商品名（スビンコットン クルーネックTシャツ）でPF-001に決まる", async () => {
    const { body } = await stock({
      product: "スビンコットン クルーネックTシャツ",
    });
    assertFound(body, "PF-001");
  });

  it("色の「黒」はブラック、「紺」はネイビーになる", async () => {
    const black = await stock({ product: "PF-001", color: "黒", size: "M" });
    assertFound(black.body, "PF-001");
    assert.equal(black.body.requested.color, "ブラック");
    assert.deepEqual(black.body.items, [
      { color: "ブラック", size: "M", quantity: 0 },
    ]);

    const navy = await stock({ product: "PF-001", color: "紺", size: "S" });
    assertFound(navy.body, "PF-001");
    assert.deepEqual(navy.body.items, [
      { color: "ネイビー", size: "S", quantity: 3 },
    ]);
  });

  it("サイズの全角（Ｌ）と「Mサイズ」を受け付ける", async () => {
    const fullWidth = await stock({
      product: "PF-001",
      color: "ホワイト",
      size: "Ｌ",
    });
    assertFound(fullWidth.body, "PF-001");
    assert.equal(fullWidth.body.size_offered, true);
    assert.deepEqual(fullWidth.body.items, [
      { color: "ホワイト", size: "L", quantity: 6 },
    ]);

    const withSuffix = await stock({
      product: "PF-001",
      color: "ホワイト",
      size: "Mサイズ",
    });
    assertFound(withSuffix.body, "PF-001");
    assert.deepEqual(withSuffix.body.items, [
      { color: "ホワイト", size: "M", quantity: 8 },
    ]);
  });

  it("「フリー」はFREEになる（RW-004のネイビー・FREEは6点）", async () => {
    const { body } = await stock({
      product: "RW-004",
      color: "ネイビー",
      size: "フリー",
    });
    assertFound(body, "RW-004");
    assert.equal(body.size_offered, true);
    assert.deepEqual(body.items, [
      { color: "ネイビー", size: "FREE", quantity: 6 },
    ]);
  });
});

describe("在庫：色やサイズを省略したとき", () => {
  it("両方省略すると、当てはまる組み合わせ（PF-001の12通り）がすべて入る", async () => {
    const { status, body } = await stock({ product: "PF-001" });
    assert.equal(status, 200);
    assertFound(body, "PF-001");
    assert.equal(body.color_offered, true);
    assert.equal(body.size_offered, true);
    assert.deepEqual(sortItems(body.items), sortItems(PF001_ITEMS));
    assert.equal(body.note, NOTE);
  });

  it('空文字（""）は省略と同じに扱う（Difyは空の値を空文字で送るため）', async () => {
    const { status, body } = await stock({
      product: "PF-001",
      color: "",
      size: "",
    });
    assert.equal(status, 200);
    assertFound(body, "PF-001");
    assert.deepEqual(sortItems(body.items), sortItems(PF001_ITEMS));
  });

  it("色だけ指定すると、その色の全サイズが入る", async () => {
    const { body } = await stock({ product: "PF-001", color: "ブラック" });
    assertFound(body, "PF-001");
    assert.deepEqual(
      sortItems(body.items),
      sortItems(PF001_ITEMS.filter((item) => item.color === "ブラック")),
    );
  });

  it("サイズだけ指定すると、そのサイズの全色が入る", async () => {
    const { body } = await stock({ product: "PF-001", size: "XL" });
    assertFound(body, "PF-001");
    assert.deepEqual(
      sortItems(body.items),
      sortItems(PF001_ITEMS.filter((item) => item.size === "XL")),
    );
  });
});

describe("在庫：展開していない色・サイズ", () => {
  it("展開していない色は、color_offeredがfalseで、messageに展開している色が入る", async () => {
    const { status, body } = await stock({
      product: "PF-001",
      color: "レッド",
      size: "M",
    });
    assert.equal(status, 200);
    assertFound(body, "PF-001");
    assert.equal(body.color_offered, false);
    assert.equal(body.size_offered, true);
    assert.deepEqual(
      body.items,
      [],
      "展開していない色なのに在庫の行があります",
    );
    for (const color of ["ホワイト", "ブラック", "ネイビー"]) {
      assert.ok(
        body.message.includes(color),
        `messageに${color}がありません：${body.message}`,
      );
    }
  });

  it("展開していないサイズは、size_offeredがfalseで、messageに展開しているサイズが入る", async () => {
    // PF-001はS〜XLで、XSはない（data/products.json）。XSをSと取り違えないかも確かめる
    const { status, body } = await stock({
      product: "PF-001",
      color: "ブラック",
      size: "XS",
    });
    assert.equal(status, 200);
    assertFound(body, "PF-001");
    assert.equal(body.color_offered, true);
    assert.equal(
      body.size_offered,
      false,
      `XSがない商品で${JSON.stringify(body.items)}が返っています`,
    );
    assert.deepEqual(body.items, []);
    assert.ok(
      body.message.includes("S、M、L、XL"),
      `messageに展開しているサイズがありません：${body.message}`,
    );
  });

  it("S・M・Lだけの商品（PF-003）でXLを指定すると、Lと取り違えずにsize_offeredがfalse", async () => {
    // XLという文字の中にLが入っているので、部分一致でLと見なさないかを確かめる
    const { body } = await stock({
      product: "PF-003",
      color: "グレー",
      size: "XL",
    });
    assertFound(body, "PF-003");
    assert.deepEqual(body.sizes, ["S", "M", "L"]);
    assert.equal(
      body.size_offered,
      false,
      `XLがない商品で${JSON.stringify(body.items)}が返っています`,
    );
    assert.deepEqual(body.items, []);
  });
});

describe("在庫：商品が1つに決まらない", () => {
  it("「Tシャツ」は3点の候補と、docs/api.mdの例どおりのmessageが返る", async () => {
    const { status, body } = await stock({ product: "Tシャツ" });
    assert.equal(status, 200);
    assert.equal(body.found, false);
    const { candidates, message } = body as NotFound;
    // Tシャツはdata/products.jsonでPF-001・LW-001・PT-001の3点
    assert.deepEqual(
      [...candidates].sort((a, b) => a.id.localeCompare(b.id)),
      [
        {
          id: "LW-001",
          name: "ヘビーウェイト ビッグTシャツ",
          brand: "LOFTWIDE",
        },
        {
          id: "PF-001",
          name: "スビンコットン クルーネックTシャツ",
          brand: "PLAINFOLD",
        },
        { id: "PT-001", name: "コンパクト リブTシャツ", brand: "PETALUNE" },
      ],
    );
    assert.equal(
      message,
      "「Tシャツ」に当てはまる商品が3点あります。どの商品か確認してください。",
    );
    assert.equal(
      "product" in body,
      false,
      "1つに決まらないのにproductがあります",
    );
  });

  it("当てはまる商品がないときは、found：falseで候補が空", async () => {
    const { status, body } = await stock({ product: "存在しない商品" });
    assert.equal(status, 200);
    assert.equal(body.found, false);
    assert.deepEqual((body as NotFound).candidates, []);
    assert.ok(
      body.message.includes("存在しない商品"),
      `messageに問い合わせた名前がありません：${body.message}`,
    );
  });
});

describe("在庫：入力チェック（400）", () => {
  it("productがないと400で、detailsにproduct", async () => {
    assertBadRequest(await getApi("/api/stock", { color: "ブラック" }), [
      "product",
    ]);
  });

  it("productが空文字・空白だけだと400", async () => {
    assertBadRequest(await getApi("/api/stock", { product: "" }), ["product"]);
    assertBadRequest(await getApi("/api/stock", { product: "   " }), [
      "product",
    ]);
  });
});
