import Link from "next/link";
import { OpenChatButton } from "@/app/(shop)/chat-actions";
import { DifyChat } from "@/app/(shop)/dify-chat";

// ショップのページに共通のヘッダーとフッター。チャットのバブルもここに置く
const NAV = [
  { href: "/#items", label: "商品一覧" },
  { href: "/#brands", label: "ブランド" },
  { href: "/#guide", label: "ご利用ガイド" },
];

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <p className="bg-ecru px-5 py-1.5 text-center text-xs">
        ポートフォリオ用のデモサイトです。ショップ・ブランド・商品・住所はすべて架空で、購入はできません。
      </p>
      <p className="flex flex-wrap justify-center gap-x-8 bg-ink px-5 py-2 text-center text-xs text-white">
        <span>税込10,000円以上のお買い上げで送料無料</span>
        <span>平日13時までのご注文は当日発送</span>
      </p>

      <header className="sticky top-0 z-20 bg-surface">
        {/* 狭い画面では店名だけになるので、中央に置く */}
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-x-8 px-5 py-4 sm:justify-start">
          <Link href="/" className="logotype shrink-0 sm:text-lg">
            SAMPLE SELECT SHOP
          </Link>
          <nav aria-label="ページ内のメニュー" className="hidden md:block">
            <ul className="flex gap-6 text-sm">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className="hover:text-indigo hover:underline hover:underline-offset-4"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {/* 狭い画面では隠す（右下のボタンと、ページ内の「チャットを開く」で開ける） */}
          <div className="ml-auto hidden sm:block">
            <OpenChatButton className="rounded-full bg-indigo px-4 py-1.5 text-sm font-medium whitespace-nowrap text-white hover:bg-indigo-deep">
              チャットで相談
            </OpenChatButton>
          </div>
        </div>
        {/* ヘッダーの下の線は、デニムの耳（セルビッジ）の赤い糸 */}
        <div className="selvedge" aria-hidden />
      </header>

      <main>{children}</main>

      <footer className="mt-20 bg-indigo-deep text-white/85">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 text-sm sm:grid-cols-2">
          <div>
            <p className="logotype text-base text-white">SAMPLE SELECT SHOP</p>
            <p className="mt-3">東京都XXX（YYY駅より徒歩5分）</p>
            <p>実店舗：毎日11時〜20時（1月1日のみ休業）</p>
          </div>
          <p>
            ポートフォリオ用のデモです。ショップ・商品・ブランド・住所は架空です。
          </p>
        </div>
      </footer>

      <DifyChat />
    </>
  );
}
