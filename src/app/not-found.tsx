import type { Metadata } from "next";
import { PageMessage } from "@/components/layout/page-message";
import { ShopFrame } from "@/components/layout/shop-frame";

export const metadata: Metadata = { title: "ページが見つかりません" };

export default function NotFound() {
  return (
    <ShopFrame>
      <PageMessage
        title="ページが見つかりません"
        titleEn="Not Found"
        link={{ href: "/", label: "トップへ戻る" }}
      />
    </ShopFrame>
  );
}
