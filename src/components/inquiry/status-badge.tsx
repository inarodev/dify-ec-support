import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { STATUSES, type Status } from "@/lib/inquiry-status";

const STYLES: Record<Status, ComponentProps<typeof Badge>> = {
  open: { variant: "outline", className: "border-primary text-primary" },
  in_progress: { variant: "info" },
  on_hold: { variant: "warning" },
  done: { variant: "muted" },
};

export function StatusBadge({ status }: { status: Status }) {
  return <Badge {...STYLES[status]}>{STATUSES[status]}</Badge>;
}
