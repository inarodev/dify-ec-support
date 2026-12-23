import type { ComponentProps } from "react";
import { Field } from "@/components/ui/field";

type Props = Omit<ComponentProps<"select">, "id" | "className" | "children"> & {
  label: string;
  error?: string;
  options: [value: string, label: string][];
};

export function SelectField({ label, error, options, ...props }: Props) {
  return (
    <Field label={label} error={error}>
      {(control) => (
        <select {...props} {...control}>
          {options.map(([value, optionLabel]) => (
            <option key={value} value={value}>
              {optionLabel}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
