import { SERIES } from "@/components/dashboard/series";
import { SeriesDot } from "@/components/dashboard/series-dot";

export function Legend() {
  return (
    <ul className="flex gap-4 text-xs text-muted-foreground">
      {SERIES.map(({ key, label }) => (
        <li key={key} className="flex items-center gap-1.5">
          <SeriesDot series={key} />
          {label}
        </li>
      ))}
    </ul>
  );
}
