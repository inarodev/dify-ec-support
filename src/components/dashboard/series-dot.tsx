import type { SERIES } from "@/components/dashboard/series";
import { cn } from "@/lib/utils";

const COLORS = { resolved: "bg-chart-1", handedOff: "bg-chart-2" };

export function SeriesDot({
  series,
}: {
  series: (typeof SERIES)[number]["key"];
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-2.5 rounded-sm", COLORS[series])}
    />
  );
}
