import { type ComponentProps, useId } from "react";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { SelectOption } from "@/types/field";

type Props<T extends string> = Omit<
  ComponentProps<typeof RadioGroup>,
  "render" | "children" | "className" | "defaultValue" | "onChange"
> & {
  legend: string;
  options: (SelectOption & { value: T })[];
  defaultValue: T;
  error?: string;
  onChange?: (value: T) => void;
};

export function RadioGroupField<T extends string>({
  legend,
  options,
  defaultValue,
  error,
  onChange,
  ...props
}: Props<T>) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <RadioGroup
      {...props}
      render={<FieldSet />}
      defaultValue={defaultValue}
      onValueChange={onChange}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
    >
      <FieldLegend variant="label">{legend}</FieldLegend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, label }) => (
          <FieldLabel
            key={value}
            htmlFor={`${id}-${value}`}
            className="cursor-pointer has-[>[data-slot=field]]:w-auto"
          >
            <Field orientation="horizontal">
              <RadioGroupItem id={`${id}-${value}`} value={value} />
              <FieldTitle>{label}</FieldTitle>
            </Field>
          </FieldLabel>
        ))}
      </div>
      {/* 送信のエラーは1つの文で知らせるので、欄ごとには読み上げない（role="alert"を外す） */}
      {error && (
        <FieldError id={errorId} role={undefined}>
          {error}
        </FieldError>
      )}
    </RadioGroup>
  );
}
