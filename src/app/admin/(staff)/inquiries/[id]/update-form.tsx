"use client";

import { startTransition, useActionState, useState } from "react";
import type { InquiryUpdate } from "@/lib/inquiry-row";
import {
  CONTACT_RECORDS,
  HOLD_REASONS,
  STATUSES,
  STOCK_RESULTS,
  type ContactRecord,
  type HoldReason,
  type Status,
  type StockResult,
} from "@/lib/inquiry-status";
import { saveInquiry, type SaveState } from "@/app/admin/(staff)/actions";

type Props = {
  id: string;
  withStock: boolean;
  /** 保存してある対応の記録（フォームの最初の値） */
  initial: InquiryUpdate;
};

const initialState: SaveState = {};

/** ラジオボタンを横に並べた選択（選んだものに色が付く） */
function Choice<T extends string>(props: {
  name: string;
  legend: string;
  options: [T | "", string][];
  value: T | "";
  onChange: (value: T | "") => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map(([value, label]) => (
          <label
            key={value || "none"}
            className="cursor-pointer rounded-md border border-line bg-surface px-3 py-1.5 text-sm has-checked:border-indigo has-checked:bg-chambray has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-indigo"
          >
            <input
              type="radio"
              name={props.name}
              value={value}
              checked={props.value === value}
              onChange={() => props.onChange(value)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function UpdateForm({ id, withStock, initial }: Props) {
  // .bindで、アクションに問い合わせのIDを先に渡しておく
  const [state, formAction, pending] = useActionState(
    saveInquiry.bind(null, id),
    initialState,
  );
  const [status, setStatus] = useState<Status | "">(initial.status);
  const [holdReason, setHoldReason] = useState<HoldReason | "">(
    initial.hold_reason ?? "",
  );
  const [contact, setContact] = useState<ContactRecord | "">(
    initial.contact_record ?? "",
  );
  const [stock, setStock] = useState<StockResult | "">(
    initial.stock_result ?? "",
  );

  const entries = <T extends string>(o: Record<T, string>) =>
    Object.entries(o) as [T, string][];

  return (
    // <form action>に渡すと、送信が終わったときにReactがフォームを元の値に戻す（リセットする）。
    // 保存した選択をそのまま見せたいので、onSubmitで送る（startTransitionの中なら、送信中の状態pendingも使える）
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="space-y-6"
    >
      <Choice
        name="status"
        legend="ステータス"
        options={entries(STATUSES)}
        value={status}
        onChange={setStatus}
      />

      {/* 保留を選んだときだけ、理由を聞く */}
      {status === "on_hold" && (
        <div className="space-y-3 rounded-md bg-ochre-pale/60 p-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">保留の理由</span>
            <select
              name="hold_reason"
              value={holdReason}
              onChange={(e) => setHoldReason(e.target.value as HoldReason | "")}
              className="w-full rounded-md border border-line bg-surface px-3 py-2"
            >
              <option value="">選んでください</option>
              {entries(HOLD_REASONS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {holdReason === "other" && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">
                理由のメモ
              </span>
              <input
                name="hold_note"
                defaultValue={initial.hold_note ?? ""}
                maxLength={200}
                className="w-full rounded-md border border-line bg-surface px-3 py-2"
              />
            </label>
          )}
        </div>
      )}

      <Choice
        name="contact_record"
        legend="お客さまへの連絡"
        options={[["", "まだ"], ...entries(CONTACT_RECORDS)]}
        value={contact}
        onChange={setContact}
      />

      {withStock && (
        <Choice
          name="stock_result"
          legend="店舗の在庫を確認した結果"
          options={[["", "未確認"], ...entries(STOCK_RESULTS)]}
          value={stock}
          onChange={setStock}
        />
      )}

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">対応メモ</span>
        <textarea
          name="staff_memo"
          rows={4}
          maxLength={1000}
          defaultValue={initial.staff_memo ?? ""}
          className="w-full rounded-md border border-line bg-surface px-3 py-2"
        />
      </label>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-md bg-indigo px-5 py-2.5 font-medium whitespace-nowrap text-white hover:bg-indigo-deep disabled:opacity-60"
        >
          {pending ? "保存しています" : "対応の記録を保存"}
        </button>
        {/* role="status"で、保存の結果を読み上げソフトにも伝える */}
        <p role="status" className="text-sm">
          {state.error ? (
            <span className="text-selvedge">{state.error}</span>
          ) : state.ok ? (
            <span className="text-ink-soft">保存しました</span>
          ) : null}
        </p>
      </div>
    </form>
  );
}
