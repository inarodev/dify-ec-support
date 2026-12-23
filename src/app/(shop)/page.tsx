import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/business-days";
import { brandName, brands, products, sizeRange, yen } from "@/lib/catalog";
import { swatchBackground } from "@/lib/swatches";
import { BrandLogo } from "@/app/(shop)/brand-logo";
import { ExampleQuestions, OpenChatButton } from "@/app/(shop)/chat-actions";
import { Garment } from "@/app/(shop)/garment";

// チャットで試せる質問の例（docs/test-questions.mdから、ボットの得意なものを選んだ）
const EXAMPLES = [
  "送料はいくらですか？",
  "身長160cmで普段Mです。PETALUNEのセンタープレスストレートパンツはMとLどっちがいいですか？",
  "PF-001の黒のMサイズ、在庫はありますか？",
  "今注文したら、いつ届きますか？",
  "Mを頼んだのにLが届きました",
];

// 最初の画面に並べる服（ブランドごとに1着）と、そのとき見せる色
const SAMPLES = [
  { id: "PF-005", color: "ネイビー" },
  { id: "LW-002", color: "オフホワイト" },
  { id: "PT-003", color: "モカ" },
  { id: "RW-001", color: "レッドチェック" },
];

// 窓口の営業時間は、返答期限の計算（business-days.ts）と同じ値を使う
const GUIDE = [
  [
    "送料",
    "全国一律660円（税込）。商品代金の合計が10,000円（税込）以上で無料です。",
  ],
  [
    "発送",
    "平日13時までのご注文は当日発送します。それ以降と休業日のご注文は、翌営業日の発送です。",
  ],
  [
    "返品・交換",
    "商品の到着後7日以内に、チャットかメールでご連絡ください。未使用・タグ付きのものに限ります。",
  ],
  [
    "お問い合わせ",
    `チャットは24時間受け付けます。スタッフの確認が必要なご相談は、平日${OPEN_HOUR}時〜${CLOSE_HOUR}時にご連絡します。`,
  ],
  [
    "実店舗",
    "東京都XXX（YYY駅より徒歩5分）。毎日11時〜20時（1月1日のみ休業）。",
  ],
] as const;

export default function Home() {
  const samples = SAMPLES.map((f) => ({
    ...f,
    product: products.find((p) => p.id === f.id)!,
  }));

  return (
    <>
      <div className="mx-auto grid max-w-7xl gap-6 px-5 pt-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* 最初の画面。何のサイトかを書く */}
        <section className="flex flex-col justify-center gap-8 overflow-hidden rounded-md bg-chambray px-6 py-8 sm:px-10">
          {/* 1文ずつ改行する。auto-phraseは、狭い画面で日本語を文節の切れ目で折り返す（「架/空」のような途中の改行を避ける） */}
          <div className="max-w-xl leading-relaxed [word-break:auto-phrase]">
            <h1 className="text-2xl font-bold sm:text-4xl">
              サンプルショップです
            </h1>
            <p className="mt-4">
              問い合わせチャットのデモのために作った、架空のセレクトショップです。
            </p>
            <p>4つの架空ブランドの服と小物を、20点載せています。</p>
            <p className="mt-3">
              送料やサイズ、在庫、届く日の目安などを、チャットで聞いてみてください。
            </p>
          </div>
          <div className="flex items-end justify-center">
            {samples.map((o, i) => (
              <Garment
                key={o.id}
                productId={o.id}
                color={o.color}
                label={`${o.product.name}（${o.color}）`}
                uid={`sample-${o.id}`}
                // 少しずつ重ねて、平置きした服を並べたように見せる
                className={`w-[27%] max-w-56 shrink-0 ${i > 0 ? "-ml-[3%]" : ""} ${i % 2 ? "translate-y-4" : ""}`}
              />
            ))}
          </div>
        </section>

        {/* チャットの案内 */}
        <aside
          className="rounded-md border border-line bg-surface p-5"
          aria-labelledby="chat-heading"
        >
          <h2 id="chat-heading" className="font-bold">
            サイズと在庫は、チャットで相談できます
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            身長と普段のサイズを送ると、ブランドごとのサイズ感をもとにおすすめのサイズをお答えします。在庫や届く日の目安も聞けます。
          </p>
          <OpenChatButton className="mt-4 w-full rounded-full bg-indigo py-2 text-sm font-medium text-white hover:bg-indigo-deep">
            チャットを開く
          </OpenChatButton>
          <h3 className="mt-5 text-sm font-medium">質問の例</h3>
          <p className="text-xs text-ink-soft">
            押すと質問をコピーして、チャットを開きます。
          </p>
          <ExampleQuestions questions={EXAMPLES} />
          <p className="mt-2 border-t border-line pt-3 text-xs leading-relaxed text-ink-soft">
            デモのため、個人情報は入力しないでください。名前や連絡先は、ダミー（例：山田花子、注文番号A-0001、hanako@example.com）で試せます。
          </p>
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            このデモは無料枠のLLM（Gemini）で動かしています。アクセスが集中した日は利用上限に達し、応答しないことがあります。
          </p>
        </aside>
      </div>

      {/* 商品一覧 */}
      <section
        id="items"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 pt-16"
        aria-labelledby="items-heading"
      >
        <h2 id="items-heading" className="text-2xl font-bold">
          商品一覧
          <span className="ml-3 text-sm font-normal text-ink-soft">
            {products.length}点
          </span>
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5">
          {products.map((p) => (
            <li key={p.id}>
              <div className="aspect-[4/5] rounded-sm bg-studio">
                <Garment
                  productId={p.id}
                  color={p.colors[0]}
                  label={`${p.name}（${p.colors[0]}）`}
                  uid={`item-${p.id}`}
                  className="size-full p-[12%]"
                />
              </div>
              {/* ブランド名は折り返せない英単語なので、文字を大きくしたときだけ途中で折り返し、カードからはみ出さないようにする */}
              <p className="mt-3 text-xs [overflow-wrap:anywhere] text-ink-soft">
                <BrandLogo brandId={p.brandId} name={brandName(p.brandId)} />
                <span className="ml-2">{p.id}</span>
              </p>
              <p className="mt-1 text-sm leading-snug">{p.name}</p>
              <p className="mt-1">
                <span className="price">{yen(p.price)}</span>
                <span className="ml-1 text-xs text-ink-soft">税込</span>
              </p>
              <ul
                className="mt-2 flex gap-1.5"
                aria-label={`色：${p.colors.join("、")}`}
              >
                {p.colors.map((c) => (
                  <li
                    key={c}
                    title={c}
                    className="size-3.5 rounded-full border border-ink/20"
                    style={{ background: swatchBackground(c) }}
                  />
                ))}
              </ul>
              <p className="mt-1 text-xs text-ink-soft">
                {p.gender}　サイズ{sizeRange(p.sizes)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ブランド */}
      <section
        id="brands"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 pt-20"
        aria-labelledby="brands-heading"
      >
        <h2 id="brands-heading" className="text-2xl font-bold">
          取り扱いブランド
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          ブランドごとにサイズ感が違います。迷ったら、チャットで身長と普段のサイズを伝えてください。
        </p>
        <ul className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {brands.map((b) => (
            <li key={b.id} className="border-t border-ink pt-5">
              <BrandLogo brandId={b.id} name={b.name} className="text-2xl" />
              <p className="text-xs text-ink-soft">{b.kana}</p>
              <p className="mt-3 text-sm leading-relaxed">{b.concept}</p>
              <p className="mt-3 text-sm">
                <span className="text-ink-soft">サイズ感 </span>
                <span className="font-medium">{b.sizeFeel}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* ご利用ガイド */}
      <section
        id="guide"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 pt-20"
        aria-labelledby="guide-heading"
      >
        <h2 id="guide-heading" className="text-2xl font-bold">
          ご利用ガイド
        </h2>
        <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {GUIDE.map(([term, text]) => (
            <div key={term} className="border-t border-line pt-4">
              <dt className="font-bold">{term}</dt>
              <dd className="mt-2 text-sm leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
