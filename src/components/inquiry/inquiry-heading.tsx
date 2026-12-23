import Link from "next/link";
import { StatusBadge } from "@/components/inquiry/status-badge";
import { Badge } from "@/components/ui/badge";
import { categoryLabel } from "@/lib/categories";
import type { InquiryRow } from "@/types/inquiry";

export function InquiryHeading({ inquiry }: { inquiry: InquiryRow }) {
  return (
    <div className="flex flex-col gap-3">
      <Link
        href="/admin/inquiries"
        className="text-sm text-primary underline-offset-4 hover:underline"
      >
        問い合わせの一覧へ
      </Link>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tabular-nums">{inquiry.id}</h1>
          <StatusBadge status={inquiry.status} />
          {inquiry.priority === "high" && (
            <Badge className="bg-destructive text-primary-foreground">
              優先
            </Badge>
          )}
        </div>
        <p className="text-muted-foreground">
          {categoryLabel(inquiry.category)}
        </p>
      </div>
    </div>
  );
}
