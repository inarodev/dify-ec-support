import type { z } from "zod";

/** APIの400で返す、どの項目がなぜだめかの一覧 */
export function issuesOf(
  error: z.ZodError,
): { field: string; message: string }[] {
  return error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}

/** フォームの入力欄ごとのエラー。1つの欄にいくつもあるときは最初の1つだけ見せる */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const { field, message } of issuesOf(error)) errors[field] ??= message;
  return errors;
}
