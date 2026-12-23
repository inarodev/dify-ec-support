"use client";

import { PageMessage } from "@/components/layout/page-message";
import { ShopFrame } from "@/components/layout/shop-frame";

export default function ErrorPage() {
  return (
    <ShopFrame>
      <PageMessage
        title="ページを表示できませんでした"
        titleEn="Error"
        link={{ href: "/", label: "トップへ戻る" }}
      />
    </ShopFrame>
  );
}
