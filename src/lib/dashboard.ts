// ダッシュボードのグラフ用に、会話ログを集計する。
// DBから読んだ行を受け取って数えるだけにする（DBなしでテストできるようにするため）。
// グラフ（クライアントコンポーネント）からも系列名を読むので、サーバー専用のものはimportしない
import {
  addDays,
  type Calendar,
  isBusinessHours,
  toJst,
} from "@/lib/business-days";
import { CATEGORIES, type CategoryCode } from "@/lib/categories";

export type LogRow = {
  category: string;
  result: "resolved" | "handed_off";
  started_at: string;
};

/** 2系列（ボットで解決／人に引き継ぎ）の件数 */
export type Split = { resolved: number; handedOff: number };

/** 系列の名前。グラフ・凡例・表で同じ名前を使う */
export const SERIES_LABELS: Record<keyof Split, string> = {
  resolved: "ボットで解決",
  handedOff: "人に引き継ぎ",
};

export type Dashboard = {
  /** 集計した期間（日本時間のYYYY-MM-DD） */
  from: string;
  to: string;
  total: number;
  resolved: number;
  handedOff: number;
  /** ボットだけで解決した割合（0〜1）。会話がなければnull */
  resolvedRate: number | null;
  /** 営業時間外（平日10時〜18時以外）に始まった会話 */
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
    if (i === undefined || !Object.hasOwn(CATEGORIES, row.category)) continue;

    const key = row.result === "handed_off" ? "handedOff" : "resolved";
    daily[i][key]++;
    hourly[hour][key]++;
    const code = row.category as CategoryCode;
    const split = categories.get(code) ?? { resolved: 0, handedOff: 0 };
    split[key]++;
    categories.set(code, split);

    if (key === "handedOff") handedOff++;
    else resolved++;
    if (!isBusinessHours(calendar, startedAt)) afterHours++;
  }

  const total = resolved + handedOff;
  const byCategory = [...categories.entries()]
    .map(([code, split]) => ({ code, label: CATEGORIES[code].label, ...split }))
    .sort((a, b) => b.resolved + b.handedOff - (a.resolved + a.handedOff));

  return {
    from,
    to,
    total,
    resolved,
    handedOff,
    resolvedRate: total === 0 ? null : resolved / total,
    afterHours,
    byCategory,
    daily,
    hourly,
  };
}
