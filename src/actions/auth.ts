"use server";

import { redirect } from "next/navigation";
import { createSession, deleteSession } from "@/lib/auth";
import { DEMO_PASSWORD, DEMO_USER } from "@/lib/demo-account";
import { fieldErrorsOf } from "@/lib/zod-errors";
import { loginSchema } from "@/schemas/auth";
import type { ActionState } from "@/types/action-state";

export async function loginAction(formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { user, password } = parsed.data;
  if (user !== DEMO_USER || password !== DEMO_PASSWORD) {
    return {
      status: "error",
      message:
        "IDかパスワードが違います。上に表示しているデモ用のIDとパスワードを入れてください。",
    };
  }
  if (!(await createSession(user))) {
    return {
      status: "error",
      message: "サーバーの設定（API_SECRET）がないため、ログインできません。",
    };
  }
  return { status: "success" };
}

export async function logoutAction(): Promise<void> {
  await deleteSession();
  redirect("/admin/login");
}
