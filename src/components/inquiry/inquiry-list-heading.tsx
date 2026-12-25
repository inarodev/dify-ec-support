import { PageHeading } from "@/components/layout/page-heading";
import { Badge } from "@/components/ui/badge";
import { urgencyOf } from "@/lib/inquiry-status";
import type { InquiryRow } from "@/types/inquiry";

export function InquiryListHeading({
  inquiries,
  now,
}: {
  inquiries: InquiryRow[];
  now: Date;
}) {
  const urgencies = inquiries.map((inquiry) => urgencyOf(inquiry, now));
  const overdueCount = urgencies.filter((u) => u.level === "overdue").length;
  const heldCount = urgencies.filter((u) => u.heldTooLong).length;

  return (
    <PageHeading title="問い合わせ">
      {(overdueCount > 0 || heldCount > 0) && (
        <p className="flex flex-wrap gap-2">
          {overdueCount > 0 && (
            <Badge variant="destructive">期限切れ{overdueCount}件</Badge>
          )}
          {heldCount > 0 && (
            <Badge variant="warning">保留のまま期限が近い{heldCount}件</Badge>
          )}
        </p>
      )}
    </PageHeading>
  );
}
