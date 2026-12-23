import { getCloudflareContext } from "@opennextjs/cloudflare";
import { authorize, errorResponse, readJson } from "@/lib/api";
import { replyDue } from "@/lib/business-days";
import { categoryLabel, priorityOf } from "@/lib/categories";
import { insertInquiry } from "@/lib/inquiry-store";
import { shopCalendar } from "@/lib/shop-calendar";
import { notifyNewInquiry } from "@/lib/slack";
import { issuesOf } from "@/lib/zod-errors";
import { newInquirySchema } from "@/schemas/inquiry";

export async function POST(request: Request) {
  const unauthorized = await authorize(request);
  if (unauthorized) return unauthorized;

  const parsed = newInquirySchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return errorResponse(400, "invalid_body", issuesOf(parsed.error));
  }
  const inquiry = parsed.data;

  const { env, ctx } = getCloudflareContext();
  const receivedAt = new Date();
  const due = replyDue(shopCalendar, receivedAt);
  const priority = priorityOf(inquiry.category);
  const id = await insertInquiry(env.DB, {
    ...inquiry,
    priority,
    received_at: receivedAt.toISOString(),
    due_at: due.dueAt,
  });

  // Difyを待たせないよう、通知はレスポンスを返したあとに送る
  ctx.waitUntil(
    notifyNewInquiry(env, {
      id,
      category: inquiry.category,
      priority,
      summary: inquiry.summary,
      dueLabel: due.label,
      adminUrl: new URL(`/admin/inquiries/${id}`, request.url).toString(),
    }),
  );

  const contact = inquiry.contact_method === "email" ? "メールで" : "お電話で";
  return Response.json(
    {
      inquiry_id: id,
      category: inquiry.category,
      category_label: categoryLabel(inquiry.category),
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
