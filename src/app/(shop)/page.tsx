import type { Metadata } from "next";
import { BrandsSection } from "@/components/home/brands-section";
import { GuideSection } from "@/components/home/guide-section";
import { HeroSection } from "@/components/home/hero-section";
import { ItemsSection } from "@/components/home/items-section";
import { JsonLd } from "@/components/ui/json-ld";
import { SITE_DESCRIPTION, SITE_NAME } from "@/config/site";
import { brands, products } from "@/lib/catalog";
import { STORE_JSON_LD, WEBSITE_JSON_LD } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: { absolute: `問い合わせチャットのデモ | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={WEBSITE_JSON_LD} />
      <JsonLd data={STORE_JSON_LD} />
      <HeroSection products={products} />
      <ItemsSection products={products} />
      <BrandsSection brands={brands} />
      <GuideSection />
    </>
  );
}
