import type { Metadata } from "next";
import { CountPanels } from "@/components/dashboard/count-panels";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";
import { ResolvedShare } from "@/components/dashboard/resolved-share";
import { requireStaff } from "@/lib/auth";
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

  return (
    <>
      <DashboardHeading dashboard={dashboard} />
      <div className="flex flex-col gap-8">
        <ResolvedShare dashboard={dashboard} />
        <CountPanels dashboard={dashboard} />
      </div>
    </>
  );
}
