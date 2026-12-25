import type { SelectOption } from "@/types/field";

// 「コード: 表示名」の一覧（STATUSESなど）を、選択肢として並べたり検証に使ったりするための関数。
// Object.keysとObject.entriesの結果はキーがstringに広がるので、asで元のキーの型に戻す

export function keysOf<K extends string>(options: Record<K, string>): K[] {
  return Object.keys(options) as K[];
}

export function entriesOf<K extends string>(
  options: Record<K, string>,
): [K, string][] {
  return Object.entries(options) as [K, string][];
}

/** 選択欄やラジオボタンに渡す形にする */
export function optionsOf<K extends string>(
  options: Record<K, string>,
): (SelectOption & { value: K })[] {
  return entriesOf(options).map(([value, label]) => ({ value, label }));
}

/** 表示名で来た値を、コードに直す。表示名でなければそのまま返す */
export function labelToKey(
  options: Record<string, string>,
  value: unknown,
): unknown {
  return entriesOf(options).find(([, label]) => label === value)?.[0] ?? value;
}
