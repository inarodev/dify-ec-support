import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SAMPLE SELECT SHOP",
  description: "架空のセレクトショップの問い合わせボット（ポートフォリオ用のデモ）",
  // デモなので、検索エンジンに載せない
  robots: { index: false, follow: false },
};

// LayoutProps<"/">はNext.jsが自動で作る型。childrenなどの型を自分で書かなくてよい
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
