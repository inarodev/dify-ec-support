// Slack通知。中身は手順7で作る。今は呼び出し口だけ
import type { CategoryCode } from "./categories";

export type InquiryNotice = {
  id: string;
  category: CategoryCode;
  priority: "high" | "normal";
  summary: string;
  dueLabel: string;
};

export async function notifyNewInquiry(env: CloudflareEnv, inquiry: InquiryNotice): Promise<void> {
  // SLACK_NOTIFYが"on"で、Webhook URLがあるときだけ送る
  if (env.SLACK_NOTIFY !== "on" || !env.SLACK_WEBHOOK_URL) return;
  // TODO（手順7）：Incoming Webhookに送る
  void inquiry;
}
