import { formatDateTime } from "@/lib/admin/format";
import { remainingLabel, type Urgency } from "@/lib/inquiry-status";

/** 返答期限と、期限切れ・期限が近い・保留のままの印。色だけに頼らず、文字でも伝える */
export function DueLabel({
  dueAt,
  urgency,
}: {
  dueAt: string;
  urgency: Urgency;
}) {
  return (
    <span className="tabular block whitespace-nowrap">
      <span
        className={
          urgency.level === "overdue" ? "font-medium text-selvedge" : undefined
        }
      >
        {formatDateTime(dueAt)}
      </span>
      {urgency.level && (
        <span
          className={`mt-0.5 block text-xs font-medium ${
            urgency.level === "overdue" ? "text-selvedge" : "text-ochre-deep"
          }`}
        >
          {urgency.level === "overdue"
            ? `期限切れ（${remainingLabel(urgency.remainingMs)}）`
            : remainingLabel(urgency.remainingMs)}
          {urgency.heldTooLong && "・保留のまま"}
        </span>
      )}
    </span>
  );
}
