import { useState } from "react";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { HOLD_REASONS, type HoldReason } from "@/lib/inquiry-status";
import { entriesOf } from "@/lib/options";

type Props = {
  reason: HoldReason | null;
  note: string | null;
  errors?: Record<string, string>;
};

export function HoldFields({ reason, note, errors }: Props) {
  const [selected, setSelected] = useState<string>(reason ?? "");

  return (
    <div className="flex flex-col gap-3 rounded-md bg-warning-muted/60 p-4">
      <SelectField
        label="保留の理由"
        name="hold_reason"
        options={[["", "選んでください"], ...entriesOf(HOLD_REASONS)]}
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
        error={errors?.hold_reason}
      />
      {selected === "other" && (
        <TextField
          label="理由のメモ"
          name="hold_note"
          defaultValue={note ?? ""}
          maxLength={200}
          error={errors?.hold_note}
        />
      )}
    </div>
  );
}
