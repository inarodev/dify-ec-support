/** Difyのナレッジと、そこに登録したファイル（knowledge/の中） */
export type Dataset = { id: string; fileName: string };

/** 変数の場所（[ノードID, 変数名]など） */
export type Selector = string[];
