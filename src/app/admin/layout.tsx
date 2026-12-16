import type { Metadata } from "next";

// スタッフ画面（ログインを含む）のタブの名前を「ページ名 | SAMPLE SELECT SHOPのスタッフ画面」にそろえる。
// templateは子のページにだけ効くので、ログインと(staff)の両方の親になるここに置く。見た目は持たない
export const metadata: Metadata = {
  title: {
    template: "%s | SAMPLE SELECT SHOPのスタッフ画面",
    default: "SAMPLE SELECT SHOPのスタッフ画面",
  },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
