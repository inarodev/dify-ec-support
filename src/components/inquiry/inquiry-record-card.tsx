import { InquiryForm } from "@/components/inquiry/inquiry-form";
import { Card } from "@/components/ui/card";
import { hasProduct } from "@/lib/categories";
import type { InquiryRow } from "@/types/inquiry";

export function InquiryRecordCard({ inquiry }: { inquiry: InquiryRow }) {
  return (
    <Card
      as="section"
      aria-labelledby="record-heading"
      className="flex flex-col gap-5"
    >
      <h2 id="record-heading" className="text-lg font-bold">
        対応の記録
      </h2>
      {/* inquiryをそのまま渡すと、お客さまの連絡先などフォームで使わない項目までブラウザに送られる */}
      <InquiryForm
        id={inquiry.id}
        needsStockCheck={hasProduct(inquiry.category)}
        record={{
          status: inquiry.status,
          hold_reason: inquiry.hold_reason,
          hold_note: inquiry.hold_note,
          contact_record: inquiry.contact_record,
          stock_result: inquiry.stock_result,
          staff_memo: inquiry.staff_memo,
        }}
      />
    </Card>
  );
}
