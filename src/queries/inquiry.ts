import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { InquiryRow } from "@/types/inquiry";

const LIST_DAYS = 60;

export async function listInquiries(): Promise<InquiryRow[]> {
  const since = new Date(Date.now() - LIST_DAYS * 24 * 60 * 60 * 1000);
  const { results } = await getCloudflareContext()
    .env.DB.prepare(
      "SELECT * FROM inquiries WHERE received_at >= ?1 ORDER BY received_at DESC",
    )
    .bind(since.toISOString())
    .all<InquiryRow>();
  return results;
}

export async function getInquiry(id: string): Promise<InquiryRow | null> {
  return getCloudflareContext()
    .env.DB.prepare("SELECT * FROM inquiries WHERE id = ?1")
    .bind(id)
    .first<InquiryRow>();
}
