import { DateTime } from "@/components/ui/date-time";
import { remainingLabel } from "@/lib/inquiry-status";
import { cn } from "@/lib/utils";
import type { Urgency } from "@/types/inquiry";

export function DueLabel({
  dueAt,
  urgency,
}: {
  dueAt: string;
  urgency: Urgency;
}) {
  const { level, heldTooLong, remainingMs } = urgency;
  const isOverdue = level === "overdue";
  const remaining = remainingLabel(remainingMs);

  return (
    <span className="flex flex-col gap-0.5 whitespace-nowrap tabular-nums">
      <span className={cn(isOverdue && "font-medium text-destructive")}>
        <DateTime iso={dueAt} />
      </span>
      {level && (
        // 色だけに頼らず、文字でも伝える
        <span
          className={cn(
            "text-xs font-medium",
            isOverdue ? "text-destructive" : "text-warning-foreground",
          )}
        >
          {isOverdue ? `期限切れ（${remaining}）` : remaining}
          {heldTooLong && "・保留のまま"}
        </span>
      )}
    </span>
  );
}
