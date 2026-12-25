import type { CategoryCode } from "@/lib/categories";
import type { Priority } from "@/types/inquiry";

export type InquiryNotice = {
  id: string;
  category: CategoryCode;
  priority: Priority;
  summary: string;
  dueLabel: string;
  adminUrl: string;
};
