import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/admin/auth";
import { DEMO_PASSWORD, DEMO_USER } from "@/lib/admin/demo-account";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "ログイン | SAMPLE SELECT SHOP スタッフ画面" };

export default async function LoginPage() {
  // ログイン済みなら、そのまま一覧へ
  if (await currentStaff()) redirect("/admin/inquiries");

  return (
    <div className="min-h-dvh">
      <div className="selvedge" aria-hidden />
      <main className="mx-auto max-w-sm px-5 py-14">
        <p className="font-mincho text-lg font-extrabold tracking-wide">SAMPLE SELECT SHOP</p>
        <h1 className="mt-1 text-2xl font-bold">スタッフ画面にログイン</h1>
        <p className="mt-3 text-sm text-ink-soft">
          ボットが引き継いだ問い合わせの対応と、ダッシュボードを見られます。
        </p>

        {/* デモなので、IDとパスワードを表示して誰でも入れるようにする */}
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md border border-dashed border-indigo/40 bg-chambray/50 px-4 py-3 text-sm">
          <dt className="text-ink-soft">デモ用ID</dt>
          <dd className="font-medium">{DEMO_USER}</dd>
          <dt className="text-ink-soft">パスワード</dt>
          <dd className="font-medium">{DEMO_PASSWORD}</dd>
        </dl>

        <div className="mt-6">
          <LoginForm />
        </div>

        <p className="mt-8 text-sm text-ink-soft">
          入力した内容は、ほかの閲覧者にも表示されます。
          <Link href="/" className="ml-1 text-indigo underline underline-offset-4">
            ショップのページへ戻る
          </Link>
        </p>
      </main>
    </div>
  );
}
