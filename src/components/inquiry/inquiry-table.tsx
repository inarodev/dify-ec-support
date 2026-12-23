import Link from "next/link";
import { DueLabel } from "@/components/inquiry/due-label";
import { StatusBadge } from "@/components/inquiry/status-badge";
import { Card } from "@/components/ui/card";
import { DateTime } from "@/components/ui/date-time";
import { categoryLabel } from "@/lib/categories";
import { CONTACT_METHODS, urgencyOf } from "@/lib/inquiry-status";
import { cn } from "@/lib/utils";
import type { InquiryRow } from "@/types/inquiry";

const HEADINGS = ["返答期限", "受付番号", "内容", "お客さま", "ステータス"];

const LEVEL_STYLES = {
  overdue: "border-l-destructive",
  soon: "border-l-warning",
};

function InquiryTableRow({ inquiry, now }: { inquiry: InquiryRow; now: Date }) {
  const urgency = urgencyOf(inquiry, now);

  return (
    <tr className="border-b border-border/70 align-top last:border-b-0 hover:bg-background">
      <td
        className={cn(
          "border-l-4 border-l-transparent px-4 py-3",
          urgency.level && LEVEL_STYLES[urgency.level],
        )}
      >
        <DueLabel dueAt={inquiry.due_at} urgency={urgency} />
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <div className="flex flex-col gap-0.5">
          <Link
            href={`/admin/inquiries/${inquiry.id}`}
            className="font-medium text-primary tabular-nums underline-offset-4 hover:underline"
          >
            {inquiry.id}
          </Link>
          <span className="text-xs text-muted-foreground">
            受付 <DateTime iso={inquiry.received_at} />
          </span>
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-col gap-0.5">
          <span className="flex gap-2 text-xs text-muted-foreground">
            {categoryLabel(inquiry.category)}
            {inquiry.priority === "high" && (
              <span className="font-medium text-destructive">優先</span>
            )}
          </span>
          <span>{inquiry.summary}</span>
        </div>
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <div className="flex flex-col gap-0.5">
          <span>{inquiry.customer_name}</span>
          <span className="text-xs text-muted-foreground">
            {CONTACT_METHODS[inquiry.contact_method]}
          </span>
        </div>
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={inquiry.status} />
      </td>
    </tr>
  );
}

type Props = { inquiries: InquiryRow[]; now: Date };

export function InquiryTable({ inquiries, now }: Props) {
  if (inquiries.length === 0) {
    return (
      <p className="py-4 text-muted-foreground">
        該当する問い合わせはありません。
      </p>
    );
  }

  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full min-w-190 text-sm">
        <caption className="sr-only">
          問い合わせの一覧（返答期限が近い順）
        </caption>
        <thead className="border-b border-border text-left whitespace-nowrap text-muted-foreground">
          <tr>
            {HEADINGS.map((heading) => (
              <th
                key={heading}
                scope="col"
                className="px-4 py-2.5 font-medium first:pl-4.5"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {inquiries.map((inquiry) => (
            <InquiryTableRow key={inquiry.id} inquiry={inquiry} now={now} />
          ))}
        </tbody>
      </table>
    </Card>
  );
}
