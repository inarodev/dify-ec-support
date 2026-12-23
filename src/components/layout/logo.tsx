import { SITE_NAME } from "@/config/site";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn("font-display font-extrabold tracking-[0.18em]", className)}
    >
      {SITE_NAME}
    </span>
  );
}
