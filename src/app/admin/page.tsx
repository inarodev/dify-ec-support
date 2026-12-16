import { redirect } from "next/navigation";

// `/admin`は問い合わせの一覧へ
export default function AdminIndex() {
  redirect("/admin/inquiries");
}
