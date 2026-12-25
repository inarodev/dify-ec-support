import { ButtonLink } from "@/components/ui/button-link";
import {
  INQUIRY_FILTERS,
  type InquiryFilter,
  matchesFilter,
} from "@/lib/inquiry-status";
import { entriesOf } from "@/lib/options";
import type { InquiryRow } from "@/types/inquiry";

export function InquiryFilterNav({
  inquiries,
  current,
}: {
  inquiries: InquiryRow[];
  current: InquiryFilter;
}) {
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
              <ButtonLink
                href={
                  filter === "active"
                    ? "/admin/inquiries"
                    : `/admin/inquiries?status=${filter}`
                }
                aria-current={isCurrent ? "page" : undefined}
                variant={isCurrent ? "default" : "outline"}
                size="sm"
              >
                {label}
                <span className="tabular-nums">{count}</span>
              </ButtonLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
