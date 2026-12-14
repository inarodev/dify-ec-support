// 会話ログ登録API（Difyから、ボットが答えるたびに呼ぶ）
// POST /api/conversation-logs
// チャットフローはメッセージごとに動くので、1会話1行にまとめて上書きする。
// - 結果：一度でも引き継いだら「引き継ぎ（handed_off）」のまま
// - 分類：引き継いだときはその分類。引き継ぎがなければ最初の分類（最初が「その他」なら、次に来た分類）
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { authorize, errorResponse, issuesOf, readJson } from "@/lib/api";
import { toCategoryCode } from "@/lib/categories";

const Body = z.object({
  conversation_id: z.string().trim().min(1).max(200),
  category: z
    .string()
    .refine((value) => toCategoryCode(value) !== null, "分類が正しくありません")
    .transform((value) => toCategoryCode(value)!),
  // 「ボットで解決」「引き継ぎ」と日本語で来ても受け付ける
  result: z.preprocess(
    (value) => (value === "ボットで解決" ? "resolved" : value === "引き継ぎ" ? "handed_off" : value),
    z.enum(["resolved", "handed_off"]),
  ),
});

// excludedは「今回入れようとした値」、conversation_logs.〜は「すでに入っていた値」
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

export async function POST(request: Request) {
  const unauthorized = await authorize(request);
  if (unauthorized) return unauthorized;

  const parsed = Body.safeParse(await readJson(request));
  if (!parsed.success) return errorResponse(400, "invalid_body", issuesOf(parsed.error));
  const { conversation_id, category, result } = parsed.data;

  const row = await getCloudflareContext()
    .env.DB.prepare(UPSERT_SQL)
    .bind(conversation_id, category, result, new Date().toISOString())
    .first();

  return Response.json(row);
}
