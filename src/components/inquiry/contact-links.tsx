import { ButtonLink } from "@/components/ui/button";
import { mailtoHref, telHref } from "@/lib/format";
import { CONTACT_METHODS } from "@/lib/inquiry-status";
import type { InquiryRow } from "@/types/inquiry";

export function ContactLinks({ inquiry }: { inquiry: InquiryRow }) {
  const { id, contact_method, contact_value, preferred_time } = inquiry;

  if (contact_method === "email") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="wrap-anywhere">{contact_value}</span>
        <ButtonLink
          href={mailtoHref(contact_value, id)}
          variant="outline"
          size="sm"
          className="border-primary py-0.5 text-primary"
        >
          メーラーで開く
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span>{CONTACT_METHODS.phone}</span>
      <a
        href={telHref(contact_value)}
        className="text-primary tabular-nums underline underline-offset-4"
      >
        {contact_value}
      </a>
      {preferred_time && (
        <span className="text-sm text-muted-foreground">
          つながりやすい時間：{preferred_time}
        </span>
      )}
    </div>
  );
}
