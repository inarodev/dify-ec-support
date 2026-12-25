import { MailIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { mailtoHref, telHref } from "@/lib/format";
import { CONTACT_METHODS } from "@/lib/inquiry-status";
import { cn } from "@/lib/utils";
import type { InquiryRow } from "@/types/inquiry";

export function ContactLinks({ inquiry }: { inquiry: InquiryRow }) {
  const {
    contact_method: method,
    contact_value: value,
    preferred_time: preferredTime,
  } = inquiry;

  if (method === "email") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="wrap-anywhere">{value}</span>
        <a
          href={mailtoHref(value, inquiry.id)}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          <MailIcon aria-hidden="true" data-icon="inline-start" />
          メーラーで開く
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span>{CONTACT_METHODS.phone}</span>
      <a
        href={telHref(value)}
        className="text-primary tabular-nums underline underline-offset-4"
      >
        {value}
      </a>
      {preferredTime && (
        <span className="text-sm text-muted-foreground">
          つながりやすい時間：{preferredTime}
        </span>
      )}
    </div>
  );
}
