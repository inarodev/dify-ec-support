import { formatDateJa } from "@/lib/business-days";
import type { Dashboard } from "@/types/dashboard";

export function DashboardHeading({ dashboard }: { dashboard: Dashboard }) {
  const { from, to, total, daily } = dashboard;

  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-bold">ダッシュボード</h1>
      <p className="text-sm text-muted-foreground tabular-nums">
        直近{daily.length}日（<time dateTime={from}>{formatDateJa(from)}</time>
        〜<time dateTime={to}>{formatDateJa(to)}</time>）のボットの会話{total}件
      </p>
    </div>
  );
}
