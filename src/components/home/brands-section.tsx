import { BrandLogo } from "@/components/home/brand-logo";
import { ShopSection } from "@/components/layout/shop-section";
import type { Brand } from "@/lib/catalog";

export function BrandsSection({ brands }: { brands: Brand[] }) {
  return (
    <ShopSection id="brands" title="取り扱いブランド">
      <p className="text-sm text-muted-foreground">
        ブランドごとにサイズ感が違います。迷ったら、チャットで身長と普段のサイズを伝えてください。
      </p>
      <ul className="grid gap-x-8 gap-y-10 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
        {brands.map(({ id, name, kana, concept, sizeFeel }) => (
          <li
            key={id}
            className="flex flex-col gap-3 border-t border-foreground pt-5 text-sm/relaxed"
          >
            <div>
              <h3 className="text-2xl">
                <BrandLogo brandId={id} name={name} />
              </h3>
              <p className="text-xs text-muted-foreground">{kana}</p>
            </div>
            <p>{concept}</p>
            <dl className="flex gap-1">
              <dt className="text-muted-foreground">サイズ感</dt>
              <dd className="font-medium">{sizeFeel}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </ShopSection>
  );
}
