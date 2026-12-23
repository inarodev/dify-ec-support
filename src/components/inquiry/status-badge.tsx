import { STATUSES, type Status } from "@/lib/inquiry-status";
import { cn } from "@/lib/utils";

const STYLES: Record<Status, string> = {
  open: "border border-primary text-primary",
  in_progress: "bg-accent text-primary-strong",
  on_hold: "bg-warning-muted text-warning-foreground",
  done: "text-muted-foreground",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-block rounded-xl px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STYLES[status],
      )}
    >
      {STATUSES[status]}
    </span>
  );
}
