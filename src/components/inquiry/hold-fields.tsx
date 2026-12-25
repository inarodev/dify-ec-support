import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { HOLD_REASONS } from "@/lib/inquiry-status";
import { optionsOf } from "@/lib/options";

type Props = {
  reason: string;
  note: string;
  errors?: Record<string, string>;
  onReasonChange: (reason: string) => void;
};

export function HoldFields({ reason, note, errors, onReasonChange }: Props) {
  return (
    <div className="flex flex-col gap-4 rounded-lg bg-warning-muted/60 p-4">
      <SelectField
        label="保留の理由"
        name="hold_reason"
        options={[
          { value: "", label: "選んでください" },
          ...optionsOf(HOLD_REASONS),
        ]}
        value={reason}
        onChange={(event) => onReasonChange(event.target.value)}
        error={errors?.hold_reason}
      />
      {reason === "other" && (
        <TextField
          label="理由のメモ"
          name="hold_note"
          defaultValue={note}
          maxLength={200}
          error={errors?.hold_note}
        />
      )}
    </div>
  );
}
