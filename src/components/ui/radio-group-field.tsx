import { type ComponentProps, useId } from "react";

type Props<T extends string> = Omit<
  ComponentProps<"fieldset">,
  "className" | "children" | "defaultValue" | "onChange"
> & {
  name: string;
  legend: string;
  options: [value: T, label: string][];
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
  ...props
}: Props<T>) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <fieldset
      {...props}
      role="radiogroup"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
      className="flex flex-col gap-2"
    >
      {/* legendはgapが効かないので、下の余白を自分で持つ */}
      <legend className="pb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <div key={value} className="relative">
            <input
              type="radio"
              id={`${id}-${value}`}
              name={name}
              value={value}
              defaultChecked={value === defaultValue}
              onChange={() => onChange?.(value)}
              className="peer sr-only"
            />
            <label
              htmlFor={`${id}-${value}`}
              className="block cursor-pointer rounded-md border border-input bg-card px-3 py-1.5 text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary hover:border-primary"
            >
              {label}
            </label>
          </div>
        ))}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
