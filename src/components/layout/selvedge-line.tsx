import { cn } from "@/lib/utils";

/** 店のしるしの帯。デニムの耳（セルビッジ）の柄 */
export function SelvedgeLine({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex h-2 items-center bg-brand-muted", className)}
    >
      <div className="h-0.5 w-full bg-brand" />
    </div>
  );
}
