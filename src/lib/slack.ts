// Slack通知（Incoming Webhook）。人に引き継いだ問い合わせを、スタッフのチャンネルに知らせる
import {
  type CategoryCode,
  categoryLabel,
  type Priority,
} from "@/lib/categories";

export type InquiryNotice = {
  id: string;
  category: CategoryCode;
  priority: Priority;
  summary: string;
  dueLabel: string;
  /** 管理画面の詳細ページのURL */
  adminUrl: string;
};

/** Slackの文で特別な意味を持つ「&」「<」「>」を置き換える（お客さんの文がリンクやメンションにならないように） */
export function escapeSlack(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * 通知の中身。textは通知のポップアップや読み上げに使われ、blocksがチャンネルに表示される。
 * 名前や連絡先などの個人情報は載せない（管理画面で見る）
 */
export function buildSlackMessage(notice: InquiryNotice) {
  const label = categoryLabel(notice.category);
  const priority = notice.priority === "high" ? "高" : "通常";
  // 要約は1行ずつ引用（>）にして、ボットが書いた文だとわかるようにする
  const quoted = escapeSlack(notice.summary)
    .split("\n")
    .map((line) => `>${line}`)
    .join("\n");

  return {
    text: `新しい問い合わせ：${notice.id}（${label}・優先度：${priority}）`,
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: `*新しい問い合わせ：${notice.id}*` },
      },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*分類*\n${label}` },
          { type: "mrkdwn", text: `*優先度*\n${priority}` },
          {
            type: "mrkdwn",
            text: `*返答期限*\n${escapeSlack(notice.dueLabel)}`,
          },
        ],
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: `*内容*\n${quoted}` },
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: `<${notice.adminUrl}|管理画面で開く>` },
      },
    ],
  };
}

/**
 * SLACK_NOTIFYが"on"で、Webhook URLがあるときだけ送る。
 * 送れなくても問い合わせの登録は済んでいるので、エラーは記録だけして投げない
 */
export async function notifyNewInquiry(
  env: Pick<CloudflareEnv, "SLACK_NOTIFY" | "SLACK_WEBHOOK_URL">,
  notice: InquiryNotice,
): Promise<void> {
  if (env.SLACK_NOTIFY !== "on" || !env.SLACK_WEBHOOK_URL) return;
  try {
    const response = await fetch(env.SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildSlackMessage(notice)),
    });
    // Webhook URLはシークレットなので、ログには出さない
    if (!response.ok)
      console.error(
        `Slackへの通知に失敗しました（${notice.id}、HTTP ${response.status}）`,
      );
  } catch (error) {
    console.error(`Slackへの通知に失敗しました（${notice.id}）`, error);
  }
}
