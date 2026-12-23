import { SERIES } from "@/components/dashboard/series";
import { cn } from "@/lib/utils";

export function Legend() {
  return (
    <ul className="flex gap-4 text-xs text-muted-foreground">
      {SERIES.map(({ key, label, dotClass }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn("size-2.5 rounded-sm", dotClass)}
          />
          {label}
        </li>
      ))}
    </ul>
  );
}
