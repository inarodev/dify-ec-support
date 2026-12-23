import { ProductCard } from "@/components/home/product-card";
import { Section } from "@/components/layout/section";
import type { Product } from "@/lib/catalog";

export function ItemsSection({ products }: { products: Product[] }) {
  return (
    <Section id="items" title="商品一覧" note={`${products.length}点`}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] md:gap-x-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </ul>
    </Section>
  );
}
