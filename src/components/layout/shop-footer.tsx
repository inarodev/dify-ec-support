import { Logo } from "@/components/layout/logo";
import { ShopContainer } from "@/components/layout/shop-container";
import { STORE } from "@/config/site";

export function ShopFooter() {
  return (
    <footer className="bg-primary-strong text-primary-foreground/85">
      <ShopContainer className="grid gap-8 py-12 text-sm md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <Logo className="text-[16px]/[1.5] text-primary-foreground" />
          <p>
            {STORE.region}
            {STORE.street}（{STORE.access}）
            <br />
            実店舗：毎日{STORE.openHour}時〜{STORE.closeHour}時（
            {STORE.closedNote}）
          </p>
        </div>
        <p>
          ポートフォリオ用のデモです。ショップ・商品・ブランド・住所は架空です。
        </p>
      </ShopContainer>
    </footer>
  );
}
