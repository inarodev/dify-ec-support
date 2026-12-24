# プロンプト

チャットフローの各ノードに入れる文章です。DSLを作るときに、このフォルダのファイルを各ノードに埋め込みます。

- `{{#ノードID.変数#}}`はDifyの変数の書き方。そのままDSLに入る（例：`{{#clock.context#}}`は「日時と営業日」の説明文）
- `{{#docs_rules.text#}}`などの`docs_〜`は、「資料をそろえる」のコードノード（`dify/code/docs.js`）の結果。ナレッジの検索結果か、見つからないときは資料の全文
- `{{> tone}}`は、DSLを作るときに`_tone.md`の中身に置き換わる（口調と共通のルールを1か所で管理するため）
- 「分類・抽出」のプロンプトは、答えを決めた形（JSON）で返すLLMノードに入る。返す項目の名前と選択肢は`src/dify/graph.ts`で決めている

| ファイル | ノード | 種類 |
| --- | --- | --- |
| `_tone.md` | （回答のLLMすべてに入る） | 共通 |
| `classify.md` | 分類：質問の分類 | システムプロンプト（分類・抽出） |
| `decide.md` | 分類：スタッフ対応を希望するか | システムプロンプト（分類・抽出） |
| `collect-check.md` | 分類：聞き取りへの返事か（別の質問・やめたい） | システムプロンプト（分類・抽出） |
| `answer-rules.md` | LLM：FAQ・発送日の確認 | システムプロンプト |
| `answer-products.md` | LLM：商品相談 | システムプロンプト |
| `offer.md` | LLM：案内と、スタッフ対応の提案 | システムプロンプト |
| `stock.md` | LLM：在庫の案内 | システムプロンプト |
| `other.md` | LLM：その他 | システムプロンプト |
| `ask.md` | LLM：足りない項目を聞く | システムプロンプト |
| `extract.md` | 抽出：聞き取り | システムプロンプト（分類・抽出） |
| `stock-params.md` | 抽出：商品・色・サイズ | システムプロンプト（分類・抽出） |
| `answer-busy.md`・`answer-cancel.md`・`answer-decline.md`・`answer-register-error.md`・`answer-summary.md` | 回答ノード（LLMを使わない定型文） | 回答 |
