import { SERIES } from "@/components/dashboard/series";
import { Card } from "@/components/ui/card";
import type { Dashboard } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

export function ResolvedShare({ dashboard }: { dashboard: Dashboard }) {
  const { total, resolved, afterHours } = dashboard;
  const resolvedRate = total === 0 ? 0 : Math.round((resolved / total) * 100);
  const afterHoursRate =
    total === 0 ? 0 : Math.round((afterHours / total) * 100);
  // 別々に四捨五入すると、足して100%にならないことがある
  const rates = { resolved: resolvedRate, handedOff: 100 - resolvedRate };

  return (
    <Card
      as="section"
      aria-labelledby="share-heading"
      className="flex flex-col gap-3 tabular-nums"
    >
      <h2 id="share-heading" className="font-bold">
        ボットだけで解決できた割合
      </h2>
      {total === 0 ? (
        <p className="text-muted-foreground">
          まだ会話がありません。デモのページからボットに話しかけると、ここに出ます。
        </p>
      ) : (
        <>
          <p className="text-4xl font-bold">
            {resolvedRate}
            <span className="pl-1 text-xl">%</span>
          </p>
          <div
            aria-hidden="true"
            className="flex h-3 gap-0.5 overflow-hidden rounded-sm"
          >
            <div className="bg-chart-1" style={{ width: `${resolvedRate}%` }} />
            <div className="grow bg-chart-2" />
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
            {SERIES.map(({ key, label, dotClass }) => (
              <div key={key} className="flex items-center gap-2">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={cn("size-2.5 rounded-sm", dotClass)}
                  />
                  {label}
                </dt>
                <dd className="font-medium">
                  {dashboard[key]}件（{rates[key]}%）
                </dd>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <dt className="text-muted-foreground">
                うち営業時間外に始まった会話
              </dt>
              <dd className="font-medium">
                {afterHours}件（{afterHoursRate}%）
              </dd>
            </div>
          </dl>
        </>
      )}
    </Card>
  );
}
