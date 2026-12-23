import type { TooltipContentProps } from "recharts";
import { SERIES } from "@/components/dashboard/series";
import type { Split } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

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
      {SERIES.map((series) => (
        <p key={series.key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-sm", series.dotClass)}
          />
          {series.label}
          <span className="grow pl-3 text-right font-medium">
            {split[series.key]}件
          </span>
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
