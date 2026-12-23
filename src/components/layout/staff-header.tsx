import Link from "next/link";
import { logoutAction } from "@/actions/auth";
import { Container } from "@/components/layout/container";
import { Logo } from "@/components/layout/logo";
import { SelvedgeLine } from "@/components/layout/selvedge-line";
import { StaffNavLink } from "@/components/layout/staff-nav-link";
import { Button } from "@/components/ui/button";
import { STAFF_NAV } from "@/config/site";

export function StaffHeader({ staff }: { staff: string }) {
  return (
    <header>
      <SelvedgeLine />
      <div className="border-b border-border bg-card">
        <Container className="flex max-w-288 flex-wrap items-center gap-x-8">
          <Link
            href="/admin/inquiries"
            className="flex items-baseline gap-2 py-3 text-sm"
          >
            <Logo />
            <span className="text-muted-foreground">スタッフ画面</span>
          </Link>
          <nav aria-label="スタッフ画面のメニュー">
            <ul className="flex gap-6">
              {STAFF_NAV.map(({ href, label }) => (
                <li key={href}>
                  <StaffNavLink href={href}>{label}</StaffNavLink>
                </li>
              ))}
            </ul>
          </nav>
          <form
            action={logoutAction}
            className="flex grow items-center justify-end gap-3 py-3 text-sm"
          >
            <span className="text-muted-foreground">{staff}でログイン中</span>
            <Button type="submit" variant="outline" size="sm">
              ログアウト
            </Button>
          </form>
        </Container>
      </div>
      <p className="border-b border-border bg-brand-muted/60 px-5 py-2 text-center text-sm text-muted-foreground">
        デモのため、個人情報は入力しないでください。入力した内容は、ほかの閲覧者にも表示されます。問い合わせの削除はできません。
      </p>
    </header>
  );
}
