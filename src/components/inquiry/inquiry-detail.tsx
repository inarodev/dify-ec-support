import type { ReactNode } from "react";
import { ContactLinks } from "@/components/inquiry/contact-links";
import { DueLabel } from "@/components/inquiry/due-label";
import { Section } from "@/components/layout/section";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="flex items-baseline gap-3 py-2.5 last:pb-0">
      <dt className="w-30 shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 grow">
        {children || <span className="text-muted-foreground">なし</span>}
      </dd>
    </div>
  );
}

function ProductSummary({ inquiry }: { inquiry: InquiryRow }) {
  const { color, size, system_stock: stock } = inquiry;

  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex gap-2">
        <span className="tabular-nums">{inquiry.product_id}</span>
        <span>{[color, size].filter(Boolean).join("・")}</span>
      </span>
      <span className="text-sm text-muted-foreground">
        受付時のシステム上の在庫：
        {stock === null ? "不明" : `${stock}点`}
        （実店舗と共有のため、店舗で確認する）
      </span>
    </div>
  );
}

export function InquiryDetail({
  inquiry,
  now,
}: {
  inquiry: InquiryRow;
  now: Date;
}) {
  const {
    hold_reason: holdReason,
    hold_note: holdNote,
    stock_result: stockResult,
  } = inquiry;

  return (
    <Section id="detail" title="問い合わせの内容">
      <Card>
        <CardContent className="flex flex-col gap-4 text-base">
          <p>{inquiry.summary}</p>
          <dl className="divide-y divide-border border-t border-border">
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
              <DueLabel
                dueAt={inquiry.due_at}
                urgency={urgencyOf(inquiry, now)}
              />
            </DetailRow>
            {holdReason && (
              <DetailRow label="保留の理由">
                {HOLD_REASONS[holdReason]}
                {holdNote && `（${holdNote}）`}
              </DetailRow>
            )}
            {stockResult && (
              <DetailRow label="店舗の確認">
                {STOCK_RESULTS[stockResult]}
              </DetailRow>
            )}
            <DetailRow label="最終更新">
              <DateTime iso={inquiry.updated_at} />
            </DetailRow>
          </dl>
        </CardContent>
      </Card>
    </Section>
  );
}
