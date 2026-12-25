import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InquiryDetail } from "@/components/inquiry/inquiry-detail";
import { InquiryHeading } from "@/components/inquiry/inquiry-heading";
import { InquiryRecordCard } from "@/components/inquiry/inquiry-record-card";
import { PageColumns } from "@/components/layout/page-columns";
import { requireStaff } from "@/lib/auth";
import { getInquiry } from "@/queries/inquiry";
import { inquiryIdSchema } from "@/schemas/inquiry";

export async function generateMetadata({
  params,
}: PageProps<"/admin/inquiries/[id]">): Promise<Metadata> {
  const { data: id } = inquiryIdSchema.safeParse((await params).id);
  if (!id) notFound();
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
      <InquiryHeading inquiry={inquiry} />
      <PageColumns aside={<InquiryRecordCard inquiry={inquiry} />}>
        <InquiryDetail inquiry={inquiry} now={new Date()} />
      </PageColumns>
    </>
  );
}
