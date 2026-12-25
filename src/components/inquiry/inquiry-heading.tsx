import Link from "next/link";
import { StatusBadge } from "@/components/inquiry/status-badge";
import { PageHeading } from "@/components/layout/page-heading";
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
      <PageHeading title={<span className="tabular-nums">{inquiry.id}</span>}>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={inquiry.status} />
          {inquiry.priority === "high" && (
            <Badge variant="destructive">優先</Badge>
          )}
          {categoryLabel(inquiry.category)}
        </div>
      </PageHeading>
    </div>
  );
}
