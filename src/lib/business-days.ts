// 営業日と返答期限の計算。
// 休業日の一覧は引数で受け取り、このファイルは何もimportしない
// （Node.jsで直接動くscripts/seed-dummy.tsや、ブラウザで動くダッシュボードのグラフからも読み込めるようにするため）。
// サーバー（Workers）の時計はUTCなので、日本時間に直してから判定する。

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** EC窓口の営業時間（平日10時〜18時） */
export const OPEN_HOUR = 10;
export const CLOSE_HOUR = 18;
/** 営業日のこの時刻より前に受け付けた問い合わせは、その日のうちに返答する */
export const SAME_DAY_CUTOFF_HOUR = 16;

export type Calendar = { closedDates: ReadonlySet<string> };

/** 休業日（YYYY-MM-DD）の一覧からカレンダーを作る。土日は一覧になくても休み */
export function createCalendar(closedDates: Iterable<string>): Calendar {
  return { closedDates: new Set(closedDates) };
}

/** 日本時間での日付（YYYY-MM-DD）と時刻 */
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

/** 曜日の1文字（日〜土） */
export function weekdayJa(dateKey: string): string {
  return WEEKDAYS[weekdayOf(dateKey)];
}

export function isWeekend(dateKey: string): boolean {
  const weekday = weekdayOf(dateKey);
  return weekday === 0 || weekday === 6;
}

/** days日後（負の数なら前）の日付 */
export function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 日本時間のその日のhour時minute分を、UTCのISO文字列にする */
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

/** dateKeyより後で、いちばん近い営業日 */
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

/** 「12月21日（月）」の形にする */
export function formatDateJa(dateKey: string): string {
  const [, month, day] = dateKey.split("-").map(Number);
  return `${month}月${day}日（${weekdayJa(dateKey)}）`;
}

export type ReplyDue = {
  /** 返答する日（日本時間のYYYY-MM-DD） */
  dueDate: string;
  /** 返答期限（その日の営業終了、UTCのISO文字列） */
  dueAt: string;
  /** お客さんに伝える言い方（例：翌営業日の12月21日（月）中） */
  label: string;
  /** 営業時間外に受け付けたか */
  afterHours: boolean;
};

/** 受け付けた日時から、返答期限を決める */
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
