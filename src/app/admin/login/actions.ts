"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession } from "@/lib/admin/auth";
import { DEMO_PASSWORD, DEMO_USER } from "@/lib/admin/demo-account";

export type LoginState = { error?: string; user?: string };

const Form = z.object({
  user: z.string().trim().max(50),
  password: z.string().max(100),
});

// useActionStateから呼ぶので、1つめの引数は前回の結果（使わない）
export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = Form.safeParse({
    user: formData.get("user"),
    password: formData.get("password"),
  });
  const user = parsed.success ? parsed.data.user : "";
  if (
    !parsed.success ||
    user !== DEMO_USER ||
    parsed.data.password !== DEMO_PASSWORD
  ) {
    // 入力したIDは残す（パスワードだけ入れ直せばよいように）
    return {
      error:
        "IDかパスワードが違います。上に表示しているデモ用のIDとパスワードを入れてください。",
      user,
    };
  }
  if (!(await createSession(user))) {
    return {
      error: "サーバーの設定（API_SECRET）がないため、ログインできません。",
      user,
    };
  }
  redirect("/admin/inquiries");
}
