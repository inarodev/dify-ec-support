import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginPanel } from "@/components/auth/login-panel";
import { currentStaff } from "@/lib/auth";

export const metadata: Metadata = {
  title: "スタッフ画面にログイン",
  description:
    "ボットが引き継いだ問い合わせに対応する、スタッフ画面のログインです。",
  alternates: { canonical: "/admin/login" },
};

export default async function LoginPage() {
  if (await currentStaff()) redirect("/admin/inquiries");

  return <LoginPanel />;
}
