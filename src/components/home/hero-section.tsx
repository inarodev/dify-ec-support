import { ChatGuide } from "@/components/home/chat-guide";
import { Garment } from "@/components/home/garment";
import { ShopContainer } from "@/components/layout/shop-container";
import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const HERO_ITEMS = [
  { id: "PF-005", color: "ネイビー" },
  { id: "LW-002", color: "オフホワイト" },
  { id: "PT-003", color: "モカ" },
  { id: "RW-001", color: "レッドチェック" },
];

export function HeroSection({ products }: { products: Product[] }) {
  const names = new Map(products.map(({ id, name }) => [id, name]));

  return (
    <ShopContainer className="grid gap-6 pt-6 md:grid-cols-[minmax(0,1fr)_clamp(17.5rem,28%,22rem)]">
      <section className="flex flex-col justify-center gap-8 overflow-hidden rounded-md bg-accent px-6 py-8 md:px-8">
        {/* auto-phraseは、「架/空」のような言葉の途中での改行を避ける */}
        <div className="flex max-w-144 flex-col gap-4 [word-break:auto-phrase]">
          <h1 className="text-2xl font-bold md:text-4xl">
            サンプルショップです
          </h1>
          <p>
            問い合わせチャットのデモのために作った、架空のセレクトショップです。
            <br />
            4つの架空ブランドの服と小物を、{products.length}点載せています。
          </p>
          <p>
            送料やサイズ、在庫、届く日の目安などを、チャットで聞いてみてください。
          </p>
        </div>
        <ul className="flex items-end justify-center">
          {HERO_ITEMS.map(({ id, color }, index) => (
            <li
              key={id}
              className={cn(
                "w-[27%] max-w-56 shrink-0",
                // 少しずつ重ねて、平置きした服を並べたように見せる
                index > 0 && "-ml-[3%]",
                index % 2 === 1 && "translate-y-4",
              )}
            >
              <Garment
                productId={id}
                color={color}
                label={`${names.get(id)}（${color}）`}
                className="w-full"
              />
            </li>
          ))}
        </ul>
      </section>
      <ChatGuide />
    </ShopContainer>
  );
}
