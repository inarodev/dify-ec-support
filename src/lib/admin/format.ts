// 管理画面の表示用。DBの日時はUTCなので、日本時間に直して見せる
import { toJst, weekdayJa } from "@/lib/business-days";

/** 「12/15（火）14:05」の形 */
export function formatDateTime(iso: string): string {
  const at = new Date(iso);
  const { dateKey, hour, minute } = toJst(at);
  const [, month, day] = dateKey.split("-").map(Number);
  return `${month}/${day}（${weekdayJa(dateKey)}）${hour}:${String(minute).padStart(2, "0")}`;
}

/** メーラーで開くリンク。宛先と件名だけ入れる（本文は入れない。返信文のAIの下書きは作らない仕様） */
export function mailtoHref(email: string, inquiryId: string): string {
  const subject = `【SAMPLE SELECT SHOP】お問い合わせ（${inquiryId}）について`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}
