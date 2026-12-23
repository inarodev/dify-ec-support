// 問い合わせ登録API（Difyから呼ぶ）
// POST /api/inquiries
// 人に引き継ぐ問い合わせをD1に保存し、受付番号と返答期限を返す。Slack通知をオンにしていれば、Slackにも通知する。
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import {
  authorize,
  categoryCode,
  errorResponse,
  issuesOf,
  optionalText,
  readJson,
} from "@/lib/api";
import { replyDue } from "@/lib/business-days";
import { canHandOff, categoryLabel, priorityOf } from "@/lib/categories";
import { insertInquiry } from "@/lib/inquiries";
import { CONTACT_METHODS, type ContactMethod } from "@/lib/inquiry-status";
import { shopCalendar } from "@/lib/shop-calendar";
import { notifyNewInquiry } from "@/lib/slack";

const Body = z
  .object({
    conversation_id: optionalText(200),
    // 分類はコード（order_change）でも日本語の名前（注文の変更・キャンセル）でも受け付ける
    category: categoryCode("人に引き継ぐ分類ではありません", canHandOff),
    summary: z.string().trim().min(1).max(1000),
    order_number: optionalText(50),
    customer_name: z.string().trim().min(1).max(100),
    // 「メール」「電話」と日本語で来ても受け付ける（表示名からコードに戻す）
    contact_method: z.preprocess(
      (value) =>
        Object.entries(CONTACT_METHODS).find(
          ([, label]) => label === value,
        )?.[0] ?? value,
      z.enum(
        Object.keys(CONTACT_METHODS) as [ContactMethod, ...ContactMethod[]],
      ),
    ),
    contact_value: z.string().trim().min(1).max(200),
    preferred_time: optionalText(100),
    product_id: optionalText(20),
    color: optionalText(30),
    size: optionalText(10),
    // 数字が文字列（"3"）で来ても受け付ける
    system_stock: z.preprocess(
      (value) =>
        value === "" || value === null
          ? undefined
          : typeof value === "string"
            ? Number(value)
            : value,
      z.number().int().min(0).optional(),
    ),
  })
  .refine(
    (body) =>
      body.contact_method !== "email" ||
      z.email().safeParse(body.contact_value).success,
    {
      message: "メールアドレスの形ではありません",
      path: ["contact_value"],
    },
  )
  .refine(
    (body) => {
      if (body.contact_method !== "phone") return true;
      const digits = body.contact_value.normalize("NFKC").replace(/\D/g, "");
      return (
        /^[0-9０-９+\-－() ]+$/.test(body.contact_value) &&
        digits.length >= 10 &&
        digits.length <= 15
      );
    },
    { message: "電話番号の形ではありません", path: ["contact_value"] },
  );

export async function POST(request: Request) {
  const unauthorized = await authorize(request);
  if (unauthorized) return unauthorized;

  const parsed = Body.safeParse(await readJson(request));
  if (!parsed.success)
    return errorResponse(400, "invalid_body", issuesOf(parsed.error));
  const body = parsed.data;

  const { env, ctx } = getCloudflareContext();
  const receivedAt = new Date();
  const due = replyDue(shopCalendar, receivedAt);
  const priority = priorityOf(body.category);

  const id = await insertInquiry(env.DB, {
    conversationId: body.conversation_id,
    category: body.category,
    priority,
    summary: body.summary,
    orderNumber: body.order_number,
    customerName: body.customer_name,
    contactMethod: body.contact_method,
    contactValue: body.contact_value,
    preferredTime: body.preferred_time,
    productId: body.product_id,
    color: body.color,
    size: body.size,
    systemStock: body.system_stock,
    receivedAt: receivedAt.toISOString(),
    dueAt: due.dueAt,
  });

  // waitUntilで、レスポンスを返したあとも通知を最後まで送る（Difyを待たせないため）
  ctx.waitUntil(
    notifyNewInquiry(env, {
      id,
      category: body.category,
      priority,
      summary: body.summary,
      dueLabel: due.label,
      // 管理画面の詳細ページ。届いたリクエストと同じドメインにする（本番でも手元でも正しいURLになる）
      adminUrl: new URL(`/admin/inquiries/${id}`, request.url).toString(),
    }),
  );

  const contact = body.contact_method === "email" ? "メールで" : "お電話で";
  return Response.json(
    {
      inquiry_id: id,
      category: body.category,
      category_label: categoryLabel(body.category),
      priority,
      received_at: receivedAt.toISOString(),
      due_at: due.dueAt,
      due_label: due.label,
      after_hours: due.afterHours,
      reply_message: `受付番号${id}で承りました。${due.label}に、担当者より${contact}ご連絡します。`,
    },
    { status: 201 },
  );
}
