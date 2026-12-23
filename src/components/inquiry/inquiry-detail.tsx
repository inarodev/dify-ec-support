import type { ReactNode } from "react";
import { ContactLinks } from "@/components/inquiry/contact-links";
import { DueLabel } from "@/components/inquiry/due-label";
import { Card } from "@/components/ui/card";
import { DateTime } from "@/components/ui/date-time";
import { hasProduct } from "@/lib/categories";
import { HOLD_REASONS, STOCK_RESULTS, urgencyOf } from "@/lib/inquiry-status";
import type { InquiryRow } from "@/types/inquiry";

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3 border-b border-border/70 py-2.5 last:border-b-0">
      <dt className="w-30 shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 grow">
        {children || <span className="text-muted-foreground">なし</span>}
      </dd>
    </div>
  );
}

function ProductSummary({ inquiry }: { inquiry: InquiryRow }) {
  const { product_id, color, size, system_stock } = inquiry;

  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex gap-2">
        <span className="tabular-nums">{product_id}</span>
        <span>{[color, size].filter(Boolean).join("・")}</span>
      </span>
      <span className="text-sm text-muted-foreground">
        受付時のシステム上の在庫：{system_stock ?? "不明"}
        点（実店舗と共有のため、店舗で確認する）
      </span>
    </div>
  );
}

type Props = { inquiry: InquiryRow; now: Date };

export function InquiryDetail({ inquiry, now }: Props) {
  const { hold_reason, hold_note, stock_result } = inquiry;

  return (
    <section aria-labelledby="detail-heading" className="flex flex-col gap-4">
      <h2 id="detail-heading" className="sr-only">
        問い合わせの内容
      </h2>
      <Card as="p" className="px-4 py-3">
        {inquiry.summary}
      </Card>
      <Card as="dl" className="px-4 py-0">
        <DetailRow label="お客さま">{inquiry.customer_name}</DetailRow>
        <DetailRow label="連絡先">
          <ContactLinks inquiry={inquiry} />
        </DetailRow>
        <DetailRow label="注文番号">{inquiry.order_number}</DetailRow>
        {hasProduct(inquiry.category) && (
          <DetailRow label="商品">
            {inquiry.product_id && <ProductSummary inquiry={inquiry} />}
          </DetailRow>
        )}
        <DetailRow label="受付">
          <DateTime iso={inquiry.received_at} />
        </DetailRow>
        <DetailRow label="返答期限">
          <DueLabel dueAt={inquiry.due_at} urgency={urgencyOf(inquiry, now)} />
        </DetailRow>
        {hold_reason && (
          <DetailRow label="保留の理由">
            {HOLD_REASONS[hold_reason]}
            {hold_note && `（${hold_note}）`}
          </DetailRow>
        )}
        {stock_result && (
          <DetailRow label="店舗の確認">
            {STOCK_RESULTS[stock_result]}
          </DetailRow>
        )}
        <DetailRow label="最終更新">
          <DateTime iso={inquiry.updated_at} />
        </DetailRow>
      </Card>
    </section>
  );
}
