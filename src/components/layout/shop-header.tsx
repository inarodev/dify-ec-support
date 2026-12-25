import Link from "next/link";
import { OpenChatButton } from "@/components/chat/open-chat-button";
import { Logo } from "@/components/layout/logo";
import { SelvedgeLine } from "@/components/layout/selvedge-line";
import { ShopContainer } from "@/components/layout/shop-container";
import { SHOP_NAV } from "@/config/site";

export function ShopHeader() {
  return (
    <header className="sticky top-0 z-20 bg-card">
      <ShopContainer className="flex items-center justify-center gap-8 py-4 md:justify-start">
        <Link href="/" className="shrink-0">
          <Logo className="md:text-lg" />
        </Link>
        <nav aria-label="ページ内のメニュー" className="hidden md:block">
          <ul className="flex gap-6 text-sm">
            {SHOP_NAV.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="hover:text-primary hover:underline hover:underline-offset-4"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* 狭い画面では、右下のバブルとページ内のボタンから開ける */}
        <div className="hidden grow justify-end md:flex">
          <OpenChatButton className="py-1.5">チャットで相談</OpenChatButton>
        </div>
      </ShopContainer>
      <SelvedgeLine />
    </header>
  );
}
