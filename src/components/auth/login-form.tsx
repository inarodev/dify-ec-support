"use client";

import { CircleAlertIcon } from "lucide-react";
import { loginAction } from "@/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
      {/* 送信中に消さないと、同じエラーが続いたとき、2回目が読み上げられない */}
      {error && !isPending && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden="true" />
          <AlertDescription>
            {error.message ?? "入力を確かめてください。"}
          </AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "ログインしています" : "ログイン"}
      </Button>
    </form>
  );
}
