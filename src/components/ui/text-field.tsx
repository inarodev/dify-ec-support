import type { ComponentProps } from "react";
import { Field } from "@/components/ui/field";

type Props = Omit<ComponentProps<"input">, "id" | "className"> & {
  label: string;
  error?: string;
};

export function TextField({ label, error, ...props }: Props) {
  return (
    <Field label={label} error={error}>
      {(control) => <input {...props} {...control} />}
    </Field>
  );
}
