import { STATUSES, type Status } from "@/lib/inquiry-status";

const STYLES: Record<Status, string> = {
  open: "border border-indigo text-indigo",
  in_progress: "bg-chambray text-indigo-deep",
  on_hold: "bg-ochre-pale text-ochre-deep",
  done: "text-ink-soft",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STYLES[status]}`}
    >
      {STATUSES[status]}
    </span>
  );
}
