import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/admin/auth";
import { formatDateTime, mailtoHref } from "@/lib/admin/format";
import { getInquiry } from "@/lib/admin/inquiry-store";
import { categoryLabel, hasProduct } from "@/lib/categories";
import {
  CONTACT_METHODS,
  HOLD_REASONS,
  STOCK_RESULTS,
  urgencyOf,
} from "@/lib/inquiry-status";
import { DueLabel } from "@/app/admin/(staff)/due-label";
import { StatusBadge } from "@/app/admin/(staff)/status-badge";
import { UpdateForm } from "@/app/admin/(staff)/inquiries/[id]/update-form";

export async function generateMetadata({
  params,
}: PageProps<"/admin/inquiries/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: id };
}

/** 項目名と値の1行。値がないときは「なし」 */
function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 border-b border-line/70 py-2.5 last:border-0">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd>{children ?? <span className="text-ink-soft">なし</span>}</dd>
    </div>
  );
}

export default async function InquiryPage({
  params,
}: PageProps<"/admin/inquiries/[id]">) {
  await requireStaff();
  const { id } = await params;
  const q = await getInquiry(id);
  if (!q) notFound();

  const urgency = urgencyOf(q, new Date());
  const withStock = hasProduct(q.category);

  return (
    <>
      <Link
        href="/admin/inquiries"
        className="text-sm text-indigo underline-offset-4 hover:underline"
      >
        問い合わせの一覧へ
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="tabular text-2xl font-bold">{q.id}</h1>
        <StatusBadge status={q.status} />
        {q.priority === "high" && (
          <span className="rounded-full bg-selvedge px-2.5 py-0.5 text-xs font-medium text-white">
            優先
          </span>
        )}
      </div>
      <p className="mt-1 text-ink-soft">{categoryLabel(q.category)}</p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_minmax(0,26rem)]">
        <section aria-labelledby="detail-heading">
          <h2 id="detail-heading" className="sr-only">
            問い合わせの内容
          </h2>
          <p className="rounded-md border border-line bg-surface px-4 py-3 text-base">
            {q.summary}
          </p>

          <dl className="mt-4 rounded-md border border-line bg-surface px-4">
            <Row label="お客さま">{q.customer_name}</Row>
            <Row label="連絡先">
              {q.contact_method === "email" ? (
                <span className="flex flex-wrap items-center gap-3">
                  <span>{q.contact_value}</span>
                  {/* 宛先と件名だけ入ったメールを開く。ここからは送信しない */}
                  <a
                    href={mailtoHref(q.contact_value, q.id)}
                    className="rounded-md border border-indigo px-2.5 py-0.5 text-sm text-indigo hover:bg-chambray"
                  >
                    メーラーで開く
                  </a>
                </span>
              ) : (
                <span>
                  {CONTACT_METHODS.phone}{" "}
                  <span className="tabular">{q.contact_value}</span>
                  {q.preferred_time && (
                    <span className="ml-2 text-sm text-ink-soft">
                      つながりやすい時間：{q.preferred_time}
                    </span>
                  )}
                </span>
              )}
            </Row>
            <Row label="注文番号">
              {q.order_number && (
                <span className="tabular">{q.order_number}</span>
              )}
            </Row>
            {withStock && (
              <Row label="商品">
                {q.product_id && (
                  <span>
                    <span className="tabular">{q.product_id}</span>{" "}
                    {[q.color, q.size].filter(Boolean).join("・")}
                    <span className="mt-0.5 block text-sm text-ink-soft">
                      受付時のシステム上の在庫：{q.system_stock ?? "不明"}
                      点（実店舗と共有のため、店舗で確認する）
                    </span>
                  </span>
                )}
              </Row>
            )}
            <Row label="受付">
              <span className="tabular">{formatDateTime(q.received_at)}</span>
            </Row>
            <Row label="返答期限">
              <DueLabel dueAt={q.due_at} urgency={urgency} />
            </Row>
            {q.status === "on_hold" && q.hold_reason && (
              <Row label="保留の理由">
                {HOLD_REASONS[q.hold_reason]}
                {q.hold_note && `（${q.hold_note}）`}
              </Row>
            )}
            {q.stock_result && (
              <Row label="店舗の確認">{STOCK_RESULTS[q.stock_result]}</Row>
            )}
            <Row label="最終更新">
              <span className="tabular">{formatDateTime(q.updated_at)}</span>
            </Row>
          </dl>
        </section>

        <section
          aria-labelledby="record-heading"
          className="rounded-md border border-line bg-surface p-5"
        >
          <h2 id="record-heading" className="mb-5 text-lg font-bold">
            対応の記録
          </h2>
          {/* qをそのまま渡すと、フォームで使わない項目（お客さまの連絡先など）までブラウザに送るので、使う項目だけにする */}
          <UpdateForm
            id={q.id}
            withStock={withStock}
            initial={{
              status: q.status,
              hold_reason: q.hold_reason,
              hold_note: q.hold_note,
              contact_record: q.contact_record,
              stock_result: q.stock_result,
              staff_memo: q.staff_memo,
            }}
          />
        </section>
      </div>
    </>
  );
}
