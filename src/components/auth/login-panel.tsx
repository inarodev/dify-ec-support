import Link from "next/link";
import { DemoAccount } from "@/components/auth/demo-account";
import { LoginForm } from "@/components/auth/login-form";
import { PageHeading } from "@/components/layout/page-heading";
import { Card, CardContent } from "@/components/ui/card";
import { SITE_NAME } from "@/config/site";

export function LoginPanel() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{SITE_NAME}</p>
        <PageHeading title="スタッフ画面にログイン">
          <p>
            ボットが引き継いだ問い合わせの対応と、ダッシュボードを見られます。
          </p>
        </PageHeading>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-5">
          <DemoAccount />
          <LoginForm />
        </CardContent>
      </Card>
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
