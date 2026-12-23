import { urgencyOf } from "@/lib/inquiry-status";
import type { InquiryRow } from "@/types/inquiry";

type Props = { inquiries: InquiryRow[]; now: Date };

export function InquiryListHeading({ inquiries, now }: Props) {
  const urgencies = inquiries.map((inquiry) => urgencyOf(inquiry, now));
  const overdueCount = urgencies.filter((u) => u.level === "overdue").length;
  const heldCount = urgencies.filter((u) => u.heldTooLong).length;

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-2xl font-bold">問い合わせ</h1>
      <p className="flex flex-wrap gap-x-4 text-sm font-medium">
        {overdueCount > 0 && (
          <span className="text-destructive">期限切れ{overdueCount}件</span>
        )}
        {heldCount > 0 && (
          <span className="text-warning-foreground">
            保留のまま期限が近い{heldCount}件
          </span>
        )}
      </p>
    </div>
  );
}
