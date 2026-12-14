import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin/auth";
import { logout } from "./actions";
import { NavLink } from "./nav-link";

export const metadata: Metadata = { title: "SAMPLE SELECT SHOP スタッフ画面" };

export default async function StaffLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requireStaff();

  return (
    <div className="min-h-dvh">
      <div className="selvedge" aria-hidden />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-5">
          <Link href="/admin/inquiries" className="py-3">
            <span className="font-mincho font-extrabold tracking-wide">SAMPLE SELECT SHOP</span>
            <span className="ml-2 text-sm text-ink-soft">スタッフ画面</span>
          </Link>
          <nav className="flex gap-6" aria-label="スタッフ画面のメニュー">
            <NavLink href="/admin/inquiries">問い合わせ</NavLink>
            <NavLink href="/admin/dashboard">ダッシュボード</NavLink>
          </nav>
          <form action={logout} className="ml-auto flex items-center gap-3 py-3 text-sm">
            <span className="text-ink-soft">{staff}でログイン中</span>
            <button type="submit" className="rounded-md border border-line px-3 py-1 hover:bg-paper">
              ログアウト
            </button>
          </form>
        </div>
      </header>
      {/* デモ用の注意書き（仕様書） */}
      <p className="border-b border-line bg-ecru/60 px-5 py-2 text-center text-sm text-ink-soft">
        デモです。入力した内容は、ほかの閲覧者にも表示されます。問い合わせの削除はできません。
      </p>
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </div>
  );
}
