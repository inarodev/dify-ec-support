import { InquiryFilterNav } from "@/components/inquiry/inquiry-filter-nav";
import { InquiryListHeading } from "@/components/inquiry/inquiry-list-heading";
import { InquiryTable } from "@/components/inquiry/inquiry-table";
import {
  compareForList,
  type InquiryFilter,
  matchesFilter,
} from "@/lib/inquiry-status";
import type { InquiryRow } from "@/types/inquiry";

type Props = { inquiries: InquiryRow[]; filter: InquiryFilter; now: Date };

export function InquiryList({ inquiries, filter, now }: Props) {
  const matched = inquiries
    .filter((inquiry) => matchesFilter(filter, inquiry.status))
    .sort(compareForList);

  return (
    <div className="flex flex-col gap-8">
      <InquiryListHeading inquiries={inquiries} now={now} />
      <div className="flex flex-col gap-3">
        <InquiryFilterNav inquiries={inquiries} current={filter} />
        <InquiryTable inquiries={matched} now={now} />
      </div>
    </div>
  );
}
