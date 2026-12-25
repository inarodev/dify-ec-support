import type { Metadata } from "next";
import { ShopContainer } from "@/components/layout/shop-container";
import { PageMessage } from "@/components/layout/page-message";
import { ShopFrame } from "@/components/layout/shop-frame";

export const metadata: Metadata = { title: "ページが見つかりません" };

export default function NotFound() {
  return (
    <ShopFrame>
      <ShopContainer>
        <PageMessage
          title="ページが見つかりません"
          titleEn="Not Found"
          link={{ href: "/", label: "トップへ戻る" }}
        />
      </ShopContainer>
    </ShopFrame>
  );
}
