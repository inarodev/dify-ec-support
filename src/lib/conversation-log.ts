import type { ConversationLog } from "@/schemas/conversation-log";

// チャットフローはメッセージごとに動くので、1会話1行にまとめて上書きする。
// 結果は、一度でも引き継いだら引き継ぎのまま。分類は、引き継いだときの分類を優先し、
// 引き継ぎがなければ最初の分類にする（最初が「その他」なら、次に来た分類）
const UPSERT_SQL = `
  INSERT INTO conversation_logs (conversation_id, category, result, turns, started_at, updated_at)
  VALUES (?1, ?2, ?3, 1, ?4, ?4)
  ON CONFLICT (conversation_id) DO UPDATE SET
    category = CASE
      WHEN conversation_logs.result = 'resolved' AND excluded.result = 'handed_off' THEN excluded.category
      WHEN conversation_logs.result = 'resolved' AND conversation_logs.category = 'other' THEN excluded.category
      ELSE conversation_logs.category
    END,
    result = CASE
      WHEN conversation_logs.result = 'handed_off' OR excluded.result = 'handed_off' THEN 'handed_off'
      ELSE 'resolved'
    END,
    turns = conversation_logs.turns + 1,
    updated_at = excluded.updated_at
  RETURNING conversation_id, category, result, turns, started_at, updated_at
`;

export async function upsertConversationLog(
  db: D1Database,
  log: ConversationLog,
) {
  return db
    .prepare(UPSERT_SQL)
    .bind(
      log.conversation_id,
      log.category,
      log.result,
      new Date().toISOString(),
    )
    .first();
}
