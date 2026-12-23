import { z } from "zod";
import { keysOf, labelToKey } from "@/lib/options";
import { categoryCode } from "@/schemas/fields";

export const LOG_RESULTS = {
  resolved: "ボットで解決",
  handed_off: "引き継ぎ",
} as const;

export type LogResult = keyof typeof LOG_RESULTS;

export const conversationLogSchema = z.object({
  conversation_id: z.string().trim().min(1).max(200),
  category: categoryCode("分類が正しくありません"),
  result: z.preprocess(
    (value) => labelToKey(LOG_RESULTS, value),
    z.enum(keysOf(LOG_RESULTS)),
  ),
});

export type ConversationLog = z.infer<typeof conversationLogSchema>;
