import Link from "next/link";
import { DemoAccount } from "@/components/auth/demo-account";
import { LoginForm } from "@/components/auth/login-form";
import { Logo } from "@/components/layout/logo";

export function LoginPanel() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Logo />
          <h1 className="text-2xl font-bold">スタッフ画面にログイン</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          ボットが引き継いだ問い合わせの対応と、ダッシュボードを見られます。
        </p>
      </div>
      <DemoAccount />
      <LoginForm />
      <p className="text-sm text-muted-foreground">
        入力した内容は、ほかの閲覧者にも表示されます。
        <br />
        <Link href="/" className="text-primary underline underline-offset-4">
          ショップのページへ戻る
        </Link>
      </p>
    </div>
  );
}
