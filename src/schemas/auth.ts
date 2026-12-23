import { z } from "zod";

export const loginSchema = z.object({
  user: z.string().trim().min(1, "IDを入力してください。"),
  password: z.string().min(1, "パスワードを入力してください。"),
});

/** ログインのクッキーの中身。expは有効期限（ミリ秒） */
export const sessionSchema = z.object({
  user: z.string(),
  exp: z.number(),
});

export type SessionPayload = z.infer<typeof sessionSchema>;
