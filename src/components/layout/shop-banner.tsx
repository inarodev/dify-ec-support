export function ShopBanner() {
  return (
    <div className="text-center text-xs">
      <p className="bg-brand-muted px-5 py-1.5">
        ポートフォリオ用のデモサイトです。ショップ・ブランド・商品・住所はすべて架空で、購入はできません。
      </p>
      <p className="flex flex-wrap justify-center gap-x-8 bg-foreground px-5 py-2 text-primary-foreground">
        <span>税込10,000円以上のお買い上げで送料無料</span>
        <span>平日13時までのご注文は当日発送</span>
      </p>
    </div>
  );
}
