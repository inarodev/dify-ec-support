"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/admin/login/actions";

const initialState: LoginState = {};

export function LoginForm() {
  // pendingは送信中かどうか。二重に送らないよう、送信中はボタンを押せなくする
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">ID</span>
        <input
          name="user"
          autoComplete="username"
          required
          defaultValue={state.user}
          className="w-full rounded-md border border-line bg-surface px-3 py-2.5 text-base outline-none focus-visible:border-indigo"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">パスワード</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-md border border-line bg-surface px-3 py-2.5 text-base outline-none focus-visible:border-indigo"
        />
      </label>
      {state.error && (
        <p
          role="alert"
          className="rounded-md border-l-4 border-selvedge bg-surface px-3 py-2 text-sm text-selvedge"
        >
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-indigo px-4 py-2.5 font-medium text-white hover:bg-indigo-deep disabled:opacity-60"
      >
        {pending ? "ログインしています" : "ログイン"}
      </button>
    </form>
  );
}
