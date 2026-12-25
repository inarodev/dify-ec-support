import { PageHeading } from "@/components/layout/page-heading";
import { formatDateJa } from "@/lib/business-days";
import type { Dashboard } from "@/types/dashboard";

export function DashboardHeading({ dashboard }: { dashboard: Dashboard }) {
  const { from, to, total, daily } = dashboard;

  return (
    <PageHeading title="ダッシュボード">
      <p className="tabular-nums">
        直近{daily.length}日（<time dateTime={from}>{formatDateJa(from)}</time>
        〜<time dateTime={to}>{formatDateJa(to)}</time>）のボットの会話{total}件
      </p>
    </PageHeading>
  );
}
