// サーバー（Workers）の時計はUTCなので、日本時間に直してから判定する
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** EC窓口の営業時間（平日のみ） */
export const OPEN_HOUR = 10;
export const CLOSE_HOUR = 18;
/** 営業日のこの時刻より前に受け付けた問い合わせは、その日のうちに返答する */
export const SAME_DAY_CUTOFF_HOUR = 16;

export type Calendar = { closedDates: ReadonlySet<string> };

/** closedDatesは祝日や年末年始のYYYY-MM-DD。土日は入れなくても休みになる */
export function createCalendar(closedDates: Iterable<string>): Calendar {
  return { closedDates: new Set(closedDates) };
}

export function toJst(at: Date): {
  dateKey: string;
  hour: number;
  minute: number;
} {
  const jst = new Date(at.getTime() + JST_OFFSET_MS);
  return {
    dateKey: jst.toISOString().slice(0, 10),
    hour: jst.getUTCHours(),
    minute: jst.getUTCMinutes(),
  };
}

// 日付（YYYY-MM-DD）だけを扱うときは、UTCの0時として計算する（時差で日付がずれないように）
function weekdayOf(dateKey: string): number {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

export function weekdayJa(dateKey: string): string {
  return WEEKDAYS[weekdayOf(dateKey)];
}

export function isWeekend(dateKey: string): boolean {
  const weekday = weekdayOf(dateKey);
  return weekday === 0 || weekday === 6;
}

export function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function jstToIso(dateKey: string, hour: number, minute = 0): string {
  return new Date(
    Date.parse(`${dateKey}T00:00:00Z`) +
      (hour * 60 + minute) * 60 * 1000 -
      JST_OFFSET_MS,
  ).toISOString();
}

export function isBusinessDay(calendar: Calendar, dateKey: string): boolean {
  return !isWeekend(dateKey) && !calendar.closedDates.has(dateKey);
}

export function nextBusinessDay(calendar: Calendar, dateKey: string): string {
  let d = addDays(dateKey, 1);
  while (!isBusinessDay(calendar, d)) d = addDays(d, 1);
  return d;
}

export function isBusinessHours(calendar: Calendar, at: Date): boolean {
  const { dateKey, hour } = toJst(at);
  return (
    isBusinessDay(calendar, dateKey) && hour >= OPEN_HOUR && hour < CLOSE_HOUR
  );
}

export function formatDateJa(dateKey: string): string {
  const [, month, day] = dateKey.split("-").map(Number);
  return `${month}月${day}日（${weekdayJa(dateKey)}）`;
}

export type ReplyDue = {
  dueDate: string;
  /** UTCのISO文字列 */
  dueAt: string;
  /** お客さんに伝える言い方（例：翌営業日の12月21日（月）中） */
  label: string;
  afterHours: boolean;
};

export function replyDue(calendar: Calendar, receivedAt: Date): ReplyDue {
  const { dateKey, hour } = toJst(receivedAt);
  const sameDay =
    isBusinessDay(calendar, dateKey) && hour < SAME_DAY_CUTOFF_HOUR;
  const dueDate = sameDay ? dateKey : nextBusinessDay(calendar, dateKey);
  return {
    dueDate,
    dueAt: jstToIso(dueDate, CLOSE_HOUR),
    label: sameDay
      ? `本日${formatDateJa(dueDate)}中`
      : `翌営業日の${formatDateJa(dueDate)}中`,
    afterHours: !isBusinessHours(calendar, receivedAt),
  };
}
