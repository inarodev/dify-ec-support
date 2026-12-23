import type { ComponentProps } from "react";
import { Field } from "@/components/ui/field";

type Props = Omit<ComponentProps<"textarea">, "id" | "className"> & {
  label: string;
  error?: string;
};

export function TextareaField({ label, error, ...props }: Props) {
  return (
    <Field label={label} error={error}>
      {(control) => <textarea {...props} {...control} />}
    </Field>
  );
}
