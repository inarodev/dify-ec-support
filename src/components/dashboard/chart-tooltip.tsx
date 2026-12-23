import type { TooltipContentProps } from "recharts";
import { SERIES } from "@/components/dashboard/series";
import { SeriesDot } from "@/components/dashboard/series-dot";
import type { Split } from "@/types/dashboard";

type Props = Pick<
  TooltipContentProps,
  "active" | "payload" | "label" | "labelFormatter"
>;

export function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
}: Props) {
  if (!active || !payload?.length) return null;
  const split: Split = payload[0].payload;

  return (
    <div className="flex flex-col gap-1 rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground tabular-nums shadow-sm">
      <p className="font-medium">
        {labelFormatter ? labelFormatter(label, payload) : label}
      </p>
      {SERIES.map(({ key, label: name }) => (
        <p key={key} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5">
            <SeriesDot series={key} />
            {name}
          </span>
          <span className="font-medium">{split[key]}件</span>
        </p>
      ))}
      <p className="flex justify-between border-t border-border pt-1 text-muted-foreground">
        合計
        <span className="font-medium text-foreground">
          {split.resolved + split.handedOff}件
        </span>
      </p>
    </div>
  );
}
