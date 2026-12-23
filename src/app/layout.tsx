import type { Metadata } from "next";
import { Archivo, Zen_Kaku_Gothic_New } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/config/site";
import "@/app/globals.css";

const zenKaku = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  // 日本語の字は使う分だけ後から読み込まれる。先に読み込むのは英数字だけ
  subsets: ["latin"],
  variable: "--font-zen-kaku",
  display: "swap",
});
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "ja_JP",
    siteName: SITE_NAME,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image" },
  // 架空のショップなので、検索結果に出さない
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${zenKaku.variable} ${archivo.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-md focus:bg-card focus:px-4 focus:py-2"
        >
          本文へ移動
        </a>
        {children}
      </body>
    </html>
  );
}
