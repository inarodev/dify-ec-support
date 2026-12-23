import { PageMessage } from "@/components/layout/page-message";

export default function NotFound() {
  return (
    <PageMessage
      title="ページが見つかりません"
      titleEn="Not Found"
      link={{ href: "/admin/inquiries", label: "問い合わせの一覧へ" }}
    />
  );
}
