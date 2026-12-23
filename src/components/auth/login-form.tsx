"use client";

import { loginAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useActionForm } from "@/hooks/use-action-form";

export function LoginForm() {
  const { error, isPending, formRef, formAction, handleSubmit } = useActionForm(
    loginAction,
    "/admin/inquiries",
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      className="flex flex-col gap-5"
    >
      <TextField
        label="ID"
        name="user"
        autoComplete="username"
        required
        error={error?.fieldErrors?.user}
      />
      <TextField
        label="パスワード"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={error?.fieldErrors?.password}
      />
      {error?.message && (
        <p
          role="alert"
          className="rounded-md border-l-4 border-destructive bg-card px-3 py-2 text-sm text-destructive"
        >
          {error.message}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "ログインしています" : "ログイン"}
      </Button>
    </form>
  );
}
