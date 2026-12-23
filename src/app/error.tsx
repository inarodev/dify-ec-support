"use client";

import { Container } from "@/components/layout/container";
import { PageMessage } from "@/components/layout/page-message";
import { ShopFrame } from "@/components/layout/shop-frame";

export default function ErrorPage() {
  return (
    <ShopFrame>
      <Container>
        <PageMessage
          title="ページを表示できませんでした"
          titleEn="Error"
          link={{ href: "/", label: "トップへ戻る" }}
        />
      </Container>
    </ShopFrame>
  );
}
