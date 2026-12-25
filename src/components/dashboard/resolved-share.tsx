import { SERIES } from "@/components/dashboard/series";
import { SeriesDot } from "@/components/dashboard/series-dot";
import { Section } from "@/components/layout/section";
import { Card, CardContent } from "@/components/ui/card";
import type { Dashboard } from "@/types/dashboard";

export function ResolvedShare({ dashboard }: { dashboard: Dashboard }) {
  const { total, resolved, afterHours } = dashboard;
  const resolvedRate = total === 0 ? 0 : Math.round((resolved / total) * 100);
  const afterHoursRate =
    total === 0 ? 0 : Math.round((afterHours / total) * 100);
  // 別々に四捨五入すると、足して100%にならないことがある
  const rates = { resolved: resolvedRate, handedOff: 100 - resolvedRate };

  return (
    <Section id="share" title="ボットだけで解決できた割合">
      <Card>
        <CardContent className="flex flex-col gap-3 tabular-nums">
          {total === 0 ? (
            <p className="text-muted-foreground">
              まだ会話がありません。デモのページからボットに話しかけると、ここに出ます。
            </p>
          ) : (
            <>
              <p className="flex items-baseline gap-1 text-4xl font-semibold">
                {resolvedRate}
                <span className="text-xl">%</span>
              </p>
              <div
                aria-hidden="true"
                className="flex h-3 gap-0.5 overflow-hidden rounded-sm"
              >
                <div
                  className="bg-chart-1"
                  style={{ width: `${resolvedRate}%` }}
                />
                <div className="grow bg-chart-2" />
              </div>
              <dl className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
                {SERIES.map(({ key, label }) => (
                  <div key={key} className="flex items-center gap-2">
                    <dt className="flex items-center gap-2 text-muted-foreground">
                      <SeriesDot series={key} />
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
        </CardContent>
      </Card>
    </Section>
  );
}
