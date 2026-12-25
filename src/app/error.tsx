"use client";

import { ShopContainer } from "@/components/layout/shop-container";
import { PageMessage } from "@/components/layout/page-message";
import { ShopFrame } from "@/components/layout/shop-frame";

export default function ErrorPage() {
  return (
    <ShopFrame>
      <ShopContainer>
        <PageMessage
          title="ページを表示できませんでした"
          titleEn="Error"
          link={{ href: "/", label: "トップへ戻る" }}
        />
      </ShopContainer>
    </ShopFrame>
  );
}
