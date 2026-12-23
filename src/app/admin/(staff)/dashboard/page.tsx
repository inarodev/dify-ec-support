import type { Metadata } from "next";
import { CountPanels } from "@/components/dashboard/count-panels";
import { ResolvedShare } from "@/components/dashboard/resolved-share";
import { requireStaff } from "@/lib/auth";
import { formatDateJa } from "@/lib/business-days";
import { DEMO_DAYS } from "@/lib/dummy-data";
import { getDashboard } from "@/queries/dashboard";

export const metadata: Metadata = {
  title: "ダッシュボード",
  description:
    "ボットだけで解決できた割合と、日別・時間帯別・分類別の件数です。",
  alternates: { canonical: "/admin/dashboard" },
};

export default async function DashboardPage() {
  await requireStaff();
  const dashboard = await getDashboard();
  const { from, to, total } = dashboard;

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">ダッシュボード</h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          直近{DEMO_DAYS}日（{formatDateJa(from)}〜{formatDateJa(to)}
          ）のボットの会話{total}件
        </p>
      </div>
      <ResolvedShare dashboard={dashboard} />
      <CountPanels dashboard={dashboard} />
    </>
  );
}
