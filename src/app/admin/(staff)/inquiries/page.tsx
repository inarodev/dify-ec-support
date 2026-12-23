import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InquiryList } from "@/components/inquiry/inquiry-list";
import { requireStaff } from "@/lib/auth";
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

  return (
    <InquiryList
      inquiries={await listInquiries()}
      filter={parsed.data}
      now={new Date()}
    />
  );
}
