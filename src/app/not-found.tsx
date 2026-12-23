import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { PageMessage } from "@/components/layout/page-message";
import { ShopFrame } from "@/components/layout/shop-frame";

export const metadata: Metadata = { title: "ページが見つかりません" };

export default function NotFound() {
  return (
    <ShopFrame>
      <Container>
        <PageMessage
          title="ページが見つかりません"
          titleEn="Not Found"
          link={{ href: "/", label: "トップへ戻る" }}
        />
      </Container>
    </ShopFrame>
  );
}
