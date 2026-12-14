import Link from "next/link";
import catalog from "../../data/products.json";
import { swatchBackground } from "@/lib/swatches";
import { DifyChat } from "./dify-chat";

// チャットで試せる質問の例（docs/test-questions.mdから、ボットの得意なものを選んだ）
const EXAMPLES = [
  "送料はいくらですか？",
  "身長160cmで普段Mです。PETALUNEのセンタープレスストレートパンツはMとLどっちがいいですか？",
  "PF-001の黒のMサイズ、在庫はありますか？",
  "今注文したら、いつ届きますか？",
  "Mを頼んだのにLが届きました",
];

const GUIDE = [
  ["送料", "全国一律660円（税込）。商品代金の合計が10,000円（税込）以上で無料"],
  ["発送", "平日13時までのご注文は当日発送。それ以降と休業日は翌営業日"],
  ["返品・交換", "商品の到着後7日以内に、チャットかメールでご連絡ください（未使用・タグ付きのもの）"],
  ["お問い合わせ窓口", "平日10時〜18時（土日祝・年末年始は休み）。チャットは24時間受け付けます"],
  ["実店舗", "東京都XXX（YYY駅より徒歩5分）。毎日11時〜20時（1月1日のみ休業）"],
] as const;

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

export default function Home() {
  return (
    <>
      <div className="selvedge" aria-hidden />
      <p className="bg-ecru px-5 py-2 text-center text-sm">
        ポートフォリオ用のデモサイトです。ショップ・ブランド・商品・住所はすべて架空で、購入はできません。
      </p>

      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <p className="font-mincho text-xl font-extrabold tracking-wide">SAMPLE SELECT SHOP</p>
        <Link href="/admin/login" className="text-sm text-indigo underline-offset-4 hover:underline">
          スタッフ画面（デモ）
        </Link>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-6 pb-16 lg:grid-cols-[auto_1fr_minmax(0,24rem)] lg:gap-14">
          <h1 className="vertical-heading font-mincho text-4xl leading-tight font-extrabold tracking-wider lg:text-5xl lg:leading-[1.3]">
            長く着るための、
            <br />
            ふだんの服。
          </h1>

          <div className="max-w-prose self-center">
            <p className="text-lg">
              4つのブランドから、毎日着られる服と小物を選んでいます。サイズ選びや在庫、配送のことは、右下のチャットで24時間お答えします。
            </p>
            <p className="mt-4 text-sm text-ink-soft">
              スタッフの窓口は平日10時〜18時です。チャットで受け付けたご相談のうち、スタッフの確認が必要なものは、営業時間内にご連絡します。
            </p>
          </div>

          <aside className="hang-tag self-start px-6 pb-6" aria-labelledby="try-heading">
            <h2 id="try-heading" className="font-bold">
              チャットで聞いてみる
            </h2>
            <p className="mt-1 text-sm text-ink-soft">右下のボタンを押して、たとえばこんなことを送ってみてください。</p>
            <ul className="mt-4 space-y-2 text-sm">
              {EXAMPLES.map((q) => (
                <li key={q} className="rounded-md bg-paper px-3 py-2">
                  {q}
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-soft">
              デモのため、個人情報は入力しないでください。名前や連絡先は、ダミー（例：山田花子、注文番号A-0001、hanako@example.com）で試せます。
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              このデモは無料枠のLLM（Gemini）で動かしています。アクセスが集中した日は利用上限に達し、応答しないことがあります。
            </p>
          </aside>
        </section>

        <section className="border-t border-line bg-surface" aria-labelledby="brands-heading">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <h2 id="brands-heading" className="font-mincho text-2xl font-extrabold">
              ブランド
            </h2>
            <p className="mt-2 text-sm text-ink-soft">ブランドごとにサイズ感が違います。迷ったら、チャットで身長と普段のサイズを伝えてください。</p>
            <ul className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {catalog.brands.map((brand) => (
                <li key={brand.id} className="border-t-2 border-ink pt-4">
                  <p className="font-mincho text-lg font-extrabold tracking-wide">{brand.name}</p>
                  <p className="text-xs text-ink-soft">{brand.kana}</p>
                  <p className="mt-3 text-sm">
                    <span className="text-ink-soft">サイズ感 </span>
                    <span className="font-medium">{brand.sizeFeel}</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed">{brand.concept}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 商品は、展示会のラインシート（品番・商品名・色・サイズ・価格の一覧）の形で並べる */}
        <section className="mx-auto max-w-6xl px-5 py-14" aria-labelledby="items-heading">
          <h2 id="items-heading" className="font-mincho text-2xl font-extrabold">
            取り扱い商品
          </h2>
          {catalog.brands.map((brand) => (
            <div key={brand.id} className="mt-10">
              <h3 className="font-mincho font-extrabold tracking-wide">{brand.name}</h3>
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {catalog.products
                  .filter((p) => p.brandId === brand.id)
                  .map((p) => (
                    <li
                      key={p.id}
                      className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[5rem_1fr_auto] lg:grid-cols-[5rem_minmax(0,1.4fr)_minmax(0,1.6fr)_7rem_6rem]"
                    >
                      <span className="tabular text-sm text-ink-soft">{p.id}</span>
                      <span>
                        {p.name}
                        <span className="ml-2 text-xs text-ink-soft">{p.gender}</span>
                      </span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:col-start-2 lg:col-start-auto">
                        {p.colors.map((c) => (
                          <span key={c} className="inline-flex items-center gap-1.5">
                            <span
                              className="inline-block size-3.5 rounded-full border border-ink/15"
                              style={{ background: swatchBackground(c) }}
                              aria-hidden
                            />
                            {c}
                          </span>
                        ))}
                      </span>
                      <span className="text-sm text-ink-soft sm:col-start-2 lg:col-start-auto">{p.sizes.join("・")}</span>
                      <span className="tabular sm:row-start-1 sm:col-start-3 sm:text-right lg:col-start-auto lg:row-start-auto">
                        {yen(p.price)}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="border-t border-line bg-surface" aria-labelledby="guide-heading">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <h2 id="guide-heading" className="font-mincho text-2xl font-extrabold">
              ご利用ガイド
            </h2>
            <dl className="mt-6 max-w-3xl">
              {GUIDE.map(([term, text]) => (
                <div key={term} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[10rem_1fr] sm:gap-6">
                  <dt className="font-medium">{term}</dt>
                  <dd className="text-sm leading-relaxed">{text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-ink-soft">そのほかのことも、チャットでお気軽にお聞きください。</p>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 py-10 text-sm text-ink-soft">
        <p>SAMPLE SELECT SHOP（架空のショップ）東京都XXX、YYY駅より徒歩5分</p>
        <p className="mt-2">
          制作：inaro.dev
          <a
            href="https://github.com/inarodev/dify-ec-support"
            className="ml-4 text-indigo underline-offset-4 hover:underline"
          >
            ソースコード（GitHub）
          </a>
        </p>
      </footer>

      <DifyChat />
    </>
  );
}
