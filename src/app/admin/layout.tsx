import { IBM_Plex_Sans_JP } from "next/font/google";
import { SkipLink } from "@/components/layout/skip-link";
import { cn } from "@/lib/utils";

// 日本語の書体はCSSだけで約100KBあるので、ショップのページで読み込まれないように、src/app/layout.tsxでなくここに置く
const plex = IBM_Plex_Sans_JP({
  weight: ["400", "500", "600"],
  // 先読みすると、日本語の字が全部読み込まれる。止めると、使う字の分だけになる
  preload: false,
  fallback: ["Hiragino Sans", "Yu Gothic", "sans-serif"],
  display: "swap",
});

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className={cn("flex grow flex-col", plex.className)}>
      <SkipLink />
      {children}
    </div>
  );
}
