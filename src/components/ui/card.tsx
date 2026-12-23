import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "aside" | "dl" | "p";
};

export function Card({ as: Tag = "div", className, ...props }: Props) {
  return (
    <Tag
      className={cn("rounded-md border border-border bg-card p-5", className)}
      {...props}
    />
  );
}
