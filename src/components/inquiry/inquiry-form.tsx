"use client";

import { useState } from "react";
import { saveInquiryAction } from "@/actions/inquiry";
import { HoldFields } from "@/components/inquiry/hold-fields";
import { Button } from "@/components/ui/button";
import { RadioGroupField } from "@/components/ui/radio-group-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { useActionForm } from "@/hooks/use-action-form";
import { CONTACT_RECORDS, STATUSES, STOCK_RESULTS } from "@/lib/inquiry-status";
import { optionsOf } from "@/lib/options";
import type { InquiryRecord } from "@/schemas/inquiry";

type Props = {
  id: string;
  needsStockCheck: boolean;
  record: InquiryRecord;
};

export function InquiryForm({ id, needsStockCheck, record }: Props) {
  const { state, error, isPending, formRef, formAction, handleSubmit } =
    useActionForm((formData) => saveInquiryAction(id, formData));
  const [status, setStatus] = useState(record.status);
  // ステータスを切り替えて戻したときに、選んだ理由が消えないように、ここで持つ
  const [holdReason, setHoldReason] = useState<string>(
    record.hold_reason ?? "",
  );
  const errors = error?.fieldErrors;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6"
    >
      <RadioGroupField
        name="status"
        legend="ステータス"
        options={optionsOf(STATUSES)}
        defaultValue={record.status}
        error={errors?.status}
        onChange={setStatus}
      />
      {status === "on_hold" && (
        <HoldFields
          reason={holdReason}
          note={record.hold_note ?? ""}
          errors={errors}
          onReasonChange={setHoldReason}
        />
      )}
      <RadioGroupField
        name="contact_record"
        legend="お客さまへの連絡"
        options={[{ value: "", label: "まだ" }, ...optionsOf(CONTACT_RECORDS)]}
        defaultValue={record.contact_record ?? ""}
        error={errors?.contact_record}
      />
      {needsStockCheck && (
        <RadioGroupField
          name="stock_result"
          legend="店舗の在庫を確認した結果"
          options={[
            { value: "", label: "未確認" },
            ...optionsOf(STOCK_RESULTS),
          ]}
          defaultValue={record.stock_result ?? ""}
          error={errors?.stock_result}
        />
      )}
      <TextareaField
        label="対応メモ"
        name="staff_memo"
        maxLength={1000}
        defaultValue={record.staff_memo ?? ""}
        error={errors?.staff_memo}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "保存しています" : "対応の記録を保存"}
        </Button>
        <p role="status" className="text-sm">
          {state.status === "success" && !isPending && (
            <span className="text-muted-foreground">保存しました</span>
          )}
          {/* 送信中に消さないと、同じエラーが続いたとき、2回目が読み上げられない */}
          {error && !isPending && (
            <span className="text-destructive">
              {error.message ?? "入力を確かめてください。"}
            </span>
          )}
        </p>
      </div>
    </form>
  );
}
