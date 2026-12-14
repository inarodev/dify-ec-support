import type { Metadata } from "next";
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";
import "./globals.css";

// 日本語の文字は数が多いので、Googleフォントは文字の範囲ごとに分けたファイルを、使う分だけ読み込む。
// subsetsのlatinは、最初に読み込んでおく（preload）英数字の分
const zenKaku = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-zen-kaku",
  display: "swap",
});
const shippori = Shippori_Mincho({
  weight: ["600", "800"],
  subsets: ["latin"],
  variable: "--font-shippori",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SAMPLE SELECT SHOP",
  description: "架空のセレクトショップの問い合わせボット（ポートフォリオ用のデモ）",
  // デモなので、検索エンジンに載せない
  robots: { index: false, follow: false },
};

// LayoutProps<"/">はNext.jsが自動で作る型。childrenなどの型を自分で書かなくてよい
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${zenKaku.variable} ${shippori.variable}`}>
      <body className="min-h-dvh font-sans text-[15px] leading-relaxed">{children}</body>
    </html>
  );
}
