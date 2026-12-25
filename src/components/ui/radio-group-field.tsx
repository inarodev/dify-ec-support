import { useId } from "react";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type Props<T extends string> = {
  name: string;
  legend: string;
  options: { value: T; label: string }[];
  defaultValue: T;
  error?: string;
  onChange?: (value: T) => void;
};

export function RadioGroupField<T extends string>({
  name,
  legend,
  options,
  defaultValue,
  error,
  onChange,
}: Props<T>) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <RadioGroup
      render={<FieldSet />}
      name={name}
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
