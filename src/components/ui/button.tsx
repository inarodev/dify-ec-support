import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-strong",
  outline:
    "border border-border bg-card hover:border-primary hover:bg-accent/40",
};

const SIZES = {
  sm: "rounded-md px-3 py-1 text-sm",
  md: "rounded-md px-5 py-2.5 font-medium",
  pill: "rounded-2xl px-4 py-2 text-sm font-medium",
};

type Style = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES };

function styleOf({ variant = "primary", size = "md" }: Style): string {
  return cn("disabled:opacity-60", VARIANTS[variant], SIZES[size]);
}

type ButtonProps = ComponentProps<"button"> & Style;

export function Button({
  variant,
  size,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(styleOf({ variant, size }), className)}
      {...props}
    />
  );
}

type ButtonLinkProps = ComponentProps<"a"> & Style;

export function ButtonLink({
  variant,
  size,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <a className={cn(styleOf({ variant, size }), className)} {...props}>
      {children}
    </a>
  );
}
