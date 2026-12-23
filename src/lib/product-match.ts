// 在庫APIで、お客さんの言い方（品番・商品名・色・サイズ）からDBの商品を探す。

export type ProductForMatch = {
  id: string;
  name: string;
  brand: string;
  item_type: string;
};

/** 全角・半角、大文字・小文字、空白の違いをそろえる（例：「ＰＦ－００１」→「pf-001」） */
export function normalizeText(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
}

/**
 * 商品を探す。見つかった候補を返す（1件なら特定できた、2件以上なら絞り込みが必要、0件なら見つからない）。
 * 1. 品番が一致する、または文の中に品番がある（例：「RW-005のブラック」）
 * 2. 商品名が丸ごと含まれる、または商品名の一部が問い合わせそのもの（例：「Tシャツ」）
 * 3. 商品名の単語・種類・ブランドの一致を点数にして、いちばん高いもの
 */
export function findProducts<T extends ProductForMatch>(
  products: T[],
  query: string,
): T[] {
  const q = normalizeText(query);
  if (!q) return [];

  const byId = products.filter((p) => q.includes(normalizeText(p.id)));
  if (byId.length > 0) return byId;

  const byName = products.filter((p) => {
    const name = normalizeText(p.name);
    return q.includes(name) || name.includes(q);
  });
  if (byName.length > 0) return byName;

  const scored = products.map((p) => {
    // 商品名は「スビンコットン クルーネックTシャツ」のように空白で区切っているので、単語ごとに比べる
    const words = p.name
      .split(/\s+/)
      .map(normalizeText)
      .filter((w) => w.length >= 2);
    let score = 0;
    for (const word of words)
      if (q.includes(word) || word.includes(q)) score += 2;
    if (q.includes(normalizeText(p.item_type))) score += 1;
    if (q.includes(normalizeText(p.brand))) score += 1;
    return { product: p, score };
  });
  const best = Math.max(...scored.map((s) => s.score));
  if (best < 2) return [];
  return scored.filter((s) => s.score === best).map((s) => s.product);
}

// よくある言い方を、商品データの色・サイズの名前に直す
const COLOR_ALIASES: Record<string, string> = {
  黒: "ブラック",
  白: "ホワイト",
  紺: "ネイビー",
  茶: "ブラウン",
  灰: "グレー",
  灰色: "グレー",
  赤: "レッド",
  緑: "グリーン",
};
const SIZE_ALIASES: Record<string, string> = {
  フリー: "FREE",
  フリーサイズ: "FREE",
  f: "FREE",
};

function matchOption(
  options: string[],
  query: string,
  aliases: Record<string, string>,
  allowPartial: boolean,
): string | null {
  let q = normalizeText(query);
  if (!q) return null;
  if (aliases[q]) q = normalizeText(aliases[q]);

  const exact = options.find((o) => normalizeText(o) === q);
  if (exact) return exact;
  if (!allowPartial) return null;
  // 「ブラック系」「レッド」のように、片方がもう片方を含むもの。1つに決まるときだけ採用する
  const partial = options.filter((o) => {
    const n = normalizeText(o);
    return n.includes(q) || q.includes(n);
  });
  return partial.length === 1 ? partial[0] : null;
}

/** 展開している色のうち、問い合わせに合うもの。なければnull */
export function matchColor(colors: string[], query: string): string | null {
  return matchOption(colors, query, COLOR_ALIASES, true);
}

/**
 * 展開しているサイズのうち、問い合わせに合うもの。なければnull。
 * サイズは部分一致にしない（「XS」に「S」、「XL」に「L」が含まれ、展開していないサイズを別のサイズと取り違えるため）
 */
export function matchSize(sizes: string[], query: string): string | null {
  // 「Mサイズ」「サイズ2」「size L」のように前後に付いた言葉は外してから比べる
  const bare = query
    .trim()
    .replace(/^(サイズ|size)\s*|\s*(サイズ|size)$/gi, "");
  return matchOption(sizes, bare, SIZE_ALIASES, false);
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "1", "2", "3", "FREE"];

/** サイズを小さい順に並べるための比較関数 */
export function compareSizes(a: string, b: string): number {
  const rank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s);
    return i === -1 ? SIZE_ORDER.length : i;
  };
  return rank(a) - rank(b);
}
