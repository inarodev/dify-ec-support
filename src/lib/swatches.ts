const SOLID: Record<string, string> = {
  ホワイト: "#fbfbf8",
  オフホワイト: "#f2efe6",
  アイボリー: "#f1ead6",
  エクリュ: "#e6dcc6",
  ベージュ: "#d8c3a2",
  グレージュ: "#bdb3a5",
  ピンクベージュ: "#e2c2b3",
  キャメル: "#b98a55",
  モカ: "#8a6a55",
  ブラウン: "#7a5235",
  カーキ: "#7d7a52",
  オリーブ: "#6b6a3a",
  オレンジ: "#d8742c",
  ラベンダー: "#b7a9d3",
  サックスブルー: "#a9c4df",
  シルバーグレー: "#b9bcc0",
  グレー: "#9a9da3",
  チャコールグレー: "#4f5258",
  ネイビー: "#263453",
  ブラック: "#1d1d1f",
};

const UNKNOWN = "#c9cdd3";

/** 地の色と、格子の色 */
const CHECKS: Record<string, [string, string]> = {
  レッドチェック: ["#a8322b", "#2a2526"],
  グリーンチェック: ["#3e5a3f", "#23292a"],
};

export function swatchFill(color: string): { base: string; check?: string } {
  const check = CHECKS[color];
  if (check) return { base: check[0], check: check[1] };
  return { base: SOLID[color] ?? UNKNOWN };
}

export function isDark(hex: string): boolean {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

export function swatchBackground(color: string): string {
  const check = CHECKS[color];
  if (check) {
    const [a, b] = check;
    return `repeating-linear-gradient(0deg, ${b}99 0 3px, transparent 3px 8px), repeating-linear-gradient(90deg, ${b}99 0 3px, transparent 3px 8px), ${a}`;
  }
  return SOLID[color] ?? UNKNOWN;
}
