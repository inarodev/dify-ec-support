import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InquiryFilterNav } from "@/components/inquiry/inquiry-filter-nav";
import { InquiryListHeading } from "@/components/inquiry/inquiry-list-heading";
import { InquiryTable } from "@/components/inquiry/inquiry-table";
import { requireStaff } from "@/lib/auth";
import { compareForList, matchesFilter } from "@/lib/inquiry-status";
import { listInquiries } from "@/queries/inquiry";
import { inquiryFilterSchema } from "@/schemas/inquiry";

export const metadata: Metadata = {
  title: "問い合わせ",
  description: "ボットが引き継いだ問い合わせを、返答期限が近い順に並べます。",
  alternates: { canonical: "/admin/inquiries" },
};

export default async function InquiriesPage({
  searchParams,
}: PageProps<"/admin/inquiries">) {
  await requireStaff();
  const parsed = inquiryFilterSchema.safeParse((await searchParams).status);
  if (!parsed.success) notFound();
  const filter = parsed.data;

  const inquiries = await listInquiries();
  const now = new Date();
  const matched = inquiries
    .filter((inquiry) => matchesFilter(filter, inquiry.status))
    .sort(compareForList);

  return (
    <>
      <InquiryListHeading inquiries={inquiries} now={now} />
      <InquiryFilterNav inquiries={inquiries} current={filter} />
      <InquiryTable inquiries={matched} now={now} />
    </>
  );
}
