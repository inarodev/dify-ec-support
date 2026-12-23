import { type ReactNode, useId } from "react";

type ControlProps = {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

type Props = {
  label: string;
  error?: string;
  children: (control: ControlProps) => ReactNode;
};

export function Field({ label, error, children }: Props) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        // iPhoneは、16pxより小さい入力欄を押すと画面を拡大してしまう
        className:
          "w-full rounded-md border border-border bg-card px-3 py-2 text-[16px]/[1.5] aria-invalid:border-destructive",
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
