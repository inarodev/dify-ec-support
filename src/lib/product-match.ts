export type ProductForMatch = {
  id: string;
  name: string;
  brand: string;
  item_type: string;
};

export function normalizeText(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
}

/** 品番、商品名の順で探し、どちらもなければ、単語・種類・ブランドの一致がいちばん多いものを返す */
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

export function matchColor(colors: string[], query: string): string | null {
  return matchOption(colors, query, COLOR_ALIASES, true);
}

export function matchSize(sizes: string[], query: string): string | null {
  // 「Mサイズ」「サイズ2」「size L」のように前後に付いた言葉は外してから比べる
  const bare = query
    .trim()
    .replace(/^(サイズ|size)\s*|\s*(サイズ|size)$/gi, "");
  // 部分一致にすると、「XS」に「S」が含まれるため、展開していないサイズを取り違える
  return matchOption(sizes, bare, SIZE_ALIASES, false);
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "1", "2", "3", "FREE"];

export function compareSizes(a: string, b: string): number {
  const rank = (s: string) => {
    const i = SIZE_ORDER.indexOf(s);
    return i === -1 ? SIZE_ORDER.length : i;
  };
  return rank(a) - rank(b);
}
