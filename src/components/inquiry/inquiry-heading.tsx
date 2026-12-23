import { StatusBadge } from "@/components/inquiry/status-badge";
import { categoryLabel } from "@/lib/categories";
import type { InquiryRow } from "@/types/inquiry";

export function InquiryHeading({ inquiry }: { inquiry: InquiryRow }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tabular-nums">{inquiry.id}</h1>
        <StatusBadge status={inquiry.status} />
        {inquiry.priority === "high" && (
          <span className="rounded-xl bg-destructive px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
            優先
          </span>
        )}
      </div>
      <p className="text-muted-foreground">{categoryLabel(inquiry.category)}</p>
    </div>
  );
}
