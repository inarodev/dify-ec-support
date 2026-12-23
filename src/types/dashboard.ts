import type { CategoryCode } from "@/lib/categories";
import type { LogResult } from "@/schemas/conversation-log";

export type LogRow = {
  category: string;
  result: LogResult;
  started_at: string;
};

export type Split = { resolved: number; handedOff: number };

export type LabeledSplit = Split & { label: string };

export type Dashboard = {
  from: string;
  to: string;
  total: number;
  resolved: number;
  handedOff: number;
  /** 営業時間外に始まった会話 */
  afterHours: number;
  byCategory: (LabeledSplit & { code: CategoryCode })[];
  daily: (LabeledSplit & { dateKey: string })[];
  hourly: (Split & { hour: number })[];
};
