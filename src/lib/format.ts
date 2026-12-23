import { SITE_NAME } from "@/config/site";
import { toJst, weekdayJa } from "@/lib/business-days";

/** DBのUTCの日時を、日本時間の「12/15（火）14:05」の形にする */
export function formatDateTime(iso: string): string {
  const { dateKey, hour, minute } = toJst(new Date(iso));
  const [, month, day] = dateKey.split("-").map(Number);
  return `${month}/${day}（${weekdayJa(dateKey)}）${hour}:${String(minute).padStart(2, "0")}`;
}

/** 返信文のAIの下書きは作らない仕様なので、宛先と件名だけを入れる */
export function mailtoHref(email: string, inquiryId: string): string {
  const subject = `【${SITE_NAME}】お問い合わせ（${inquiryId}）について`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}

export function telHref(phone: string): string {
  return `tel:${phone.normalize("NFKC").replace(/[^\d+]/g, "")}`;
}
