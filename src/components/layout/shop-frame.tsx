import type { ReactNode } from "react";
import { DifyChat } from "@/components/chat/dify-chat";
import { ShopBanner } from "@/components/layout/shop-banner";
import { ShopFooter } from "@/components/layout/shop-footer";
import { ShopHeader } from "@/components/layout/shop-header";

export function ShopFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <ShopBanner />
      <ShopHeader />
      <main id="main" className="grow pb-20">
        {children}
      </main>
      <ShopFooter />
      <DifyChat />
    </>
  );
}
