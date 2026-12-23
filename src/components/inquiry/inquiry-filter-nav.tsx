import Link from "next/link";
import {
  INQUIRY_FILTERS,
  type InquiryFilter,
  matchesFilter,
} from "@/lib/inquiry-status";
import { entriesOf } from "@/lib/options";
import { cn } from "@/lib/utils";
import type { InquiryRow } from "@/types/inquiry";

type Props = { inquiries: InquiryRow[]; current: InquiryFilter };

export function InquiryFilterNav({ inquiries, current }: Props) {
  return (
    <nav aria-label="ステータスで絞り込む">
      <ul className="flex flex-wrap gap-2">
        {entriesOf(INQUIRY_FILTERS).map(([filter, label]) => {
          const isCurrent = filter === current;
          const count = inquiries.filter((inquiry) =>
            matchesFilter(filter, inquiry.status),
          ).length;
          return (
            <li key={filter}>
              <Link
                href={
                  filter === "active"
                    ? "/admin/inquiries"
                    : `/admin/inquiries?status=${filter}`
                }
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "flex gap-1.5 rounded-2xl border border-border bg-card px-3.5 py-1 text-sm hover:border-primary",
                  isCurrent &&
                    "border-primary bg-primary text-primary-foreground",
                )}
              >
                {label}
                <span className="tabular-nums">{count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
