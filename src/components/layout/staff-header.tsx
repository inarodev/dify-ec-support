import Link from "next/link";
import { logoutAction } from "@/actions/auth";
import { Container } from "@/components/layout/container";
import { NavLink } from "@/components/layout/nav-link";
import { SelvedgeLine } from "@/components/layout/selvedge-line";
import { Button } from "@/components/ui/button";
import { SITE_NAME, STAFF_NAV } from "@/config/site";

export function StaffHeader({ staff }: { staff: string }) {
  return (
    <header>
      <div className="border-b border-border bg-card">
        <SelvedgeLine className="h-1" />
        <Container className="flex flex-wrap items-center gap-x-6 gap-y-1 py-2">
          <Link
            href="/admin/inquiries"
            className="flex items-baseline gap-2 py-1 text-lg font-semibold"
          >
            {SITE_NAME}
            {/* スマホでは、店の名前とログアウトが1段に収まるように省く */}
            <span className="hidden text-sm font-normal text-muted-foreground md:inline">
              スタッフ画面
            </span>
          </Link>
          {/* スマホでは名前の下に置き、入りきらない分は折り返して全部見せる */}
          <nav
            aria-label="スタッフ画面のメニュー"
            className="order-last w-full py-1 md:order-none md:w-auto"
          >
            <ul className="flex flex-wrap gap-1">
              {STAFF_NAV.map(({ href, label }) => (
                <li key={href}>
                  <NavLink href={href}>{label}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <form
            action={logoutAction}
            className="flex grow items-center justify-end gap-3 text-sm"
          >
            <span className="sr-only text-muted-foreground md:not-sr-only">
              {staff}でログイン中
            </span>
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
