import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function ShopContainer({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-320 px-5", className)}
      {...props}
    />
  );
}
