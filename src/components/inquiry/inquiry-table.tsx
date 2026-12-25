import Link from "next/link";
import { DueLabel } from "@/components/inquiry/due-label";
import { StatusBadge } from "@/components/inquiry/status-badge";
import { Card } from "@/components/ui/card";
import { DateTime } from "@/components/ui/date-time";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
    <TableRow className="*:px-4 *:py-3 *:align-top">
      <TableCell
        className={cn(
          "border-l-4 border-l-transparent",
          urgency.level && LEVEL_STYLES[urgency.level],
        )}
      >
        <DueLabel dueAt={inquiry.due_at} urgency={urgency} />
      </TableCell>
      <TableCell>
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
      </TableCell>
      <TableCell className="whitespace-normal">
        <div className="flex flex-col gap-0.5">
          <span className="flex gap-2 text-xs text-muted-foreground">
            {categoryLabel(inquiry.category)}
            {inquiry.priority === "high" && (
              <span className="font-medium text-destructive">優先</span>
            )}
          </span>
          <span>{inquiry.summary}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-0.5">
          <span>{inquiry.customer_name}</span>
          <span className="text-xs text-muted-foreground">
            {CONTACT_METHODS[inquiry.contact_method]}
          </span>
        </div>
      </TableCell>
      <TableCell>
        <StatusBadge status={inquiry.status} />
      </TableCell>
    </TableRow>
  );
}

export function InquiryTable({
  inquiries,
  now,
}: {
  inquiries: InquiryRow[];
  now: Date;
}) {
  if (inquiries.length === 0) {
    return (
      <p className="py-4 text-muted-foreground">
        該当する問い合わせはありません。
      </p>
    );
  }

  return (
    <Card className="py-0">
      <Table className="min-w-190">
        <TableCaption className="sr-only">
          問い合わせの一覧（返答期限が近い順）
        </TableCaption>
        <TableHeader>
          <TableRow>
            {HEADINGS.map((heading) => (
              <TableHead
                key={heading}
                scope="col"
                className="px-4 text-muted-foreground first:pl-4.5"
              >
                {heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {inquiries.map((inquiry) => (
            <InquiryTableRow key={inquiry.id} inquiry={inquiry} now={now} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
