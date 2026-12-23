import { BrandLogo } from "@/components/home/brand-logo";
import { Garment } from "@/components/home/garment";
import { brandName, type Product, sizeRange, yen } from "@/lib/catalog";
import { swatchBackground } from "@/lib/swatches";

export function ProductCard({ product }: { product: Product }) {
  const { id, name, brandId, colors, gender, price, sizes } = product;

  return (
    <li className="flex flex-col gap-3">
      <div className="aspect-4/5 rounded-sm bg-muted">
        <Garment
          productId={id}
          color={colors[0]}
          label={`${name}（${colors[0]}）`}
          className="size-full p-[12%]"
        />
      </div>
      <div className="flex flex-col gap-1">
        {/* 文字を大きくすると、折り返せない英単語のブランド名がカードからはみ出す */}
        <p className="flex flex-wrap gap-x-2 text-xs wrap-anywhere text-muted-foreground">
          <BrandLogo brandId={brandId} name={brandName(brandId)} />
          <span>{id}</span>
        </p>
        <h3 className="text-sm/snug">{name}</h3>
        <p className="flex items-baseline gap-1">
          <span className="font-display font-semibold tabular-nums">
            {yen(price)}
          </span>
          <span className="text-xs text-muted-foreground">税込</span>
        </p>
        <ul
          className="flex gap-1.5 py-1"
          aria-label={`色：${colors.join("、")}`}
        >
          {colors.map((color) => (
            <li
              key={color}
              title={color}
              className="size-3.5 rounded-lg border border-foreground/20"
              style={{ background: swatchBackground(color) }}
            />
          ))}
        </ul>
        <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span>{gender}</span>
          <span>サイズ{sizeRange(sizes)}</span>
        </p>
      </div>
    </li>
  );
}
