import { getCloudflareContext } from "@opennextjs/cloudflare";
import { authorize, errorResponse, readJson } from "@/lib/api";
import { upsertConversationLog } from "@/lib/conversation-log";
import { issuesOf } from "@/lib/zod-errors";
import { conversationLogSchema } from "@/schemas/conversation-log";

export async function POST(request: Request) {
  const unauthorized = await authorize(request);
  if (unauthorized) return unauthorized;

  const parsed = conversationLogSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return errorResponse(400, "invalid_body", issuesOf(parsed.error));
  }
  const { DB } = getCloudflareContext().env;
  return Response.json(await upsertConversationLog(DB, parsed.data));
}
