import {
  CategoryChart,
  DailyChart,
  HourlyChart,
} from "@/components/dashboard/charts";
import { CountPanel } from "@/components/dashboard/count-panel";
import type { Dashboard } from "@/types/dashboard";

export function CountPanels({ dashboard }: { dashboard: Dashboard }) {
  const { daily, hourly, byCategory } = dashboard;

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
      <CountPanel
        id="daily"
        title="日別の件数"
        labelHeading="日付"
        rows={daily}
      >
        <DailyChart data={daily} />
      </CountPanel>
      <CountPanel
        id="hourly"
        title="時間帯別の件数"
        note="窓口が閉まっている時間も、ボットが受け付けています。"
        labelHeading="時台"
        rows={hourly.map((row) => ({ ...row, label: `${row.hour}時` }))}
      >
        <HourlyChart data={hourly} />
      </CountPanel>
      <div className="md:col-span-2">
        <CountPanel
          id="category"
          title="分類別の件数"
          note="FAQや商品相談はボットだけで答え、注文の変更や誤配送などはスタッフに引き継ぎます。"
          labelHeading="分類"
          rows={byCategory}
        >
          <CategoryChart data={byCategory} />
        </CountPanel>
      </div>
    </div>
  );
}
