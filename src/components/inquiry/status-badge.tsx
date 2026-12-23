import { Badge } from "@/components/ui/badge";
import { STATUSES, type Status } from "@/lib/inquiry-status";

const STYLES: Record<Status, string> = {
  open: "border border-primary text-primary",
  in_progress: "bg-accent text-primary-strong",
  on_hold: "bg-warning-muted text-warning-foreground",
  done: "text-muted-foreground",
};

export function StatusBadge({ status }: { status: Status }) {
  return <Badge className={STYLES[status]}>{STATUSES[status]}</Badge>;
}
