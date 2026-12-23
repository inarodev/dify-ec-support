import {
  addDays,
  type Calendar,
  isBusinessHours,
  toJst,
} from "@/lib/business-days";
import {
  type CategoryCode,
  categoryLabel,
  isCategoryCode,
} from "@/lib/categories";
import type { LogResult } from "@/schemas/conversation-log";

export type LogRow = {
  category: string;
  result: LogResult;
  started_at: string;
};

export type Split = { resolved: number; handedOff: number };

export const SERIES_LABELS: Record<keyof Split, string> = {
  resolved: "ボットで解決",
  handedOff: "人に引き継ぎ",
};

export type Dashboard = {
  from: string;
  to: string;
  total: number;
  resolved: number;
  handedOff: number;
  /** 営業時間外に始まった会話 */
  afterHours: number;
  byCategory: ({ code: CategoryCode; label: string } & Split)[];
  daily: ({ dateKey: string; label: string } & Split)[];
  hourly: ({ hour: number } & Split)[];
};

/** 今日を含む直近days日分（日本時間）を集計する。期間外の行は数えない */
export function summarize(
  rows: LogRow[],
  now: Date,
  days: number,
  calendar: Calendar,
): Dashboard {
  const to = toJst(now).dateKey;
  const from = addDays(to, -(days - 1));

  const daily = Array.from({ length: days }, (_, i) => {
    const dateKey = addDays(from, i);
    const [, month, day] = dateKey.split("-").map(Number);
    return { dateKey, label: `${month}/${day}`, resolved: 0, handedOff: 0 };
  });
  const dayIndex = new Map(daily.map((d, i) => [d.dateKey, i]));
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    resolved: 0,
    handedOff: 0,
  }));
  const categories = new Map<CategoryCode, Split>();

  let resolved = 0;
  let handedOff = 0;
  let afterHours = 0;

  for (const row of rows) {
    const startedAt = new Date(row.started_at);
    const { dateKey, hour } = toJst(startedAt);
    const i = dayIndex.get(dateKey);
    const { category } = row;
    if (i === undefined || !isCategoryCode(category)) continue;

    const key = row.result === "handed_off" ? "handedOff" : "resolved";
    daily[i][key]++;
    hourly[hour][key]++;
    const split = categories.get(category) ?? { resolved: 0, handedOff: 0 };
    split[key]++;
    categories.set(category, split);

    if (key === "handedOff") handedOff++;
    else resolved++;
    if (!isBusinessHours(calendar, startedAt)) afterHours++;
  }

  const total = resolved + handedOff;
  const byCategory = [...categories.entries()]
    .map(([code, split]) => ({ code, label: categoryLabel(code), ...split }))
    .sort((a, b) => b.resolved + b.handedOff - (a.resolved + a.handedOff));

  return {
    from,
    to,
    total,
    resolved,
    handedOff,
    afterHours,
    byCategory,
    daily,
    hourly,
  };
}
