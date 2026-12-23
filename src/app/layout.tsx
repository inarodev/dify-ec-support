import type { Metadata } from "next";
import { Archivo, Zen_Kaku_Gothic_New } from "next/font/google";
import "@/app/globals.css";

// 日本語の文字は数が多いので、Googleフォントは文字の範囲ごとに分けたファイルを、使う分だけ読み込む。
// subsetsのlatinは、最初に読み込んでおく（preload）英数字の分
const zenKaku = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-zen-kaku",
  display: "swap",
});
// ロゴと価格の欧文。幅（wdth）を変えられる書体なので、ブランドごとにロゴの幅を変えて描き分ける
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SAMPLE SELECT SHOP",
  description:
    "架空のセレクトショップの問い合わせボット（ポートフォリオ用のデモ）",
  // デモなので、検索エンジンに載せない
  robots: { index: false, follow: false },
};

// LayoutProps<"/">はNext.jsが自動で作る型。childrenなどの型を自分で書かなくてよい
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${zenKaku.variable} ${archivo.variable}`}>
      <body className="min-h-dvh font-sans text-[15px] leading-relaxed">
        {children}
      </body>
    </html>
  );
}
