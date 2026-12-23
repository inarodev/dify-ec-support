import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InquiryDetail } from "@/components/inquiry/inquiry-detail";
import { InquiryForm } from "@/components/inquiry/inquiry-form";
import { InquiryHeading } from "@/components/inquiry/inquiry-heading";
import { Card } from "@/components/ui/card";
import { requireStaff } from "@/lib/auth";
import { hasProduct } from "@/lib/categories";
import { getInquiry } from "@/queries/inquiry";
import { inquiryIdSchema } from "@/schemas/inquiry";

export async function generateMetadata({
  params,
}: PageProps<"/admin/inquiries/[id]">): Promise<Metadata> {
  const { id } = await params;
  return {
    title: id,
    description: "引き継いだ問い合わせの内容と、対応の記録です。",
    alternates: { canonical: `/admin/inquiries/${id}` },
  };
}

export default async function InquiryPage({
  params,
}: PageProps<"/admin/inquiries/[id]">) {
  await requireStaff();
  const parsedId = inquiryIdSchema.safeParse((await params).id);
  if (!parsedId.success) notFound();
  const inquiry = await getInquiry(parsedId.data);
  if (!inquiry) notFound();

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/inquiries"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          問い合わせの一覧へ
        </Link>
        <InquiryHeading inquiry={inquiry} />
      </div>
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <InquiryDetail inquiry={inquiry} now={new Date()} />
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
            hasStock={hasProduct(inquiry.category)}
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
      </div>
    </>
  );
}
