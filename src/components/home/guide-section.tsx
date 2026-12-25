import { ShopSection } from "@/components/layout/shop-section";
import { STORE } from "@/config/site";
import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/business-days";

const GUIDE = [
  {
    term: "送料",
    text: "全国一律660円（税込）。商品代金の合計が10,000円（税込）以上で無料です。",
  },
  {
    term: "発送",
    text: "平日13時までのご注文は当日発送します。それ以降と休業日のご注文は、翌営業日の発送です。",
  },
  {
    term: "返品・交換",
    text: "商品の到着後7日以内に、チャットかメールでご連絡ください。未使用・タグ付きのものに限ります。",
  },
  {
    term: "お問い合わせ",
    text: `チャットは24時間受け付けます。スタッフの確認が必要なご相談は、平日${OPEN_HOUR}時〜${CLOSE_HOUR}時にご連絡します。`,
  },
  {
    term: "実店舗",
    text: `${STORE.region}${STORE.street}（${STORE.access}）。毎日${STORE.openHour}時〜${STORE.closeHour}時（${STORE.closedNote}）。`,
  },
];

export function GuideSection() {
  return (
    <ShopSection id="guide" title="ご利用ガイド">
      <dl className="grid gap-x-8 gap-y-6 md:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
        {GUIDE.map(({ term, text }) => (
          <div
            key={term}
            className="flex flex-col gap-2 border-t border-border pt-4"
          >
            <dt className="font-bold">{term}</dt>
            <dd className="text-sm/relaxed">{text}</dd>
          </div>
        ))}
      </dl>
    </ShopSection>
  );
}
