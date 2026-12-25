import { Archivo, Zen_Kaku_Gothic_New } from "next/font/google";
import type { ReactNode } from "react";
import { DifyChat } from "@/components/chat/dify-chat";
import { ShopBanner } from "@/components/layout/shop-banner";
import { ShopFooter } from "@/components/layout/shop-footer";
import { ShopHeader } from "@/components/layout/shop-header";
import { SkipLink } from "@/components/layout/skip-link";
import { cn } from "@/lib/utils";

const zenKaku = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  // 先読みすると、subsetsがlatinだけでも日本語の字が全部（約3MB）読み込まれる。止めると、使う字の分だけになる
  preload: false,
  variable: "--font-zen-kaku",
  display: "swap",
});
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export function ShopFrame({ children }: { children: ReactNode }) {
  return (
    <div
      data-theme="shop"
      className={cn(
        "flex grow flex-col font-sans text-base",
        zenKaku.variable,
        archivo.variable,
      )}
    >
      <SkipLink />
      <ShopBanner />
      <ShopHeader />
      <main id="main" className="grow pb-20">
        {children}
      </main>
      <ShopFooter />
      <DifyChat />
    </div>
  );
}
