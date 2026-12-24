// Difyのコードノード「日時と営業日」（JavaScript）
// 今の日本時間から、窓口が営業中か、今注文したらいつ発送・お届けかを計算し、LLMに渡す説明文を作る。
// CLOSED_DATESには、DSLを作るときにsrc/data/holidays.jsonの休業日（祝日・年末年始）が入る。

const CLOSED_DATES = /* @closed-dates */ [];

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const OPEN_HOUR = 10; // 窓口の営業時間（平日10時〜18時）
const CLOSE_HOUR = 18;
const SHIP_CUTOFF_HOUR = 13; // 平日13時までの注文は当日発送

function addDays(dateKey, days) {
  const d = new Date(dateKey + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function weekdayOf(dateKey) {
  return new Date(dateKey + "T00:00:00Z").getUTCDay();
}

function isBusinessDay(dateKey) {
  const w = weekdayOf(dateKey);
  return w !== 0 && w !== 6 && CLOSED_DATES.indexOf(dateKey) === -1;
}

function nextBusinessDay(dateKey) {
  let d = addDays(dateKey, 1);
  while (!isBusinessDay(d)) d = addDays(d, 1);
  return d;
}

// 「12月21日（月）」の形
function label(dateKey) {
  const parts = dateKey.split("-");
  return Number(parts[1]) + "月" + Number(parts[2]) + "日（" + WEEKDAYS[weekdayOf(dateKey)] + "）";
}

// now：テスト用の日時（ISO 8601）。Difyでは渡さず、今の時刻を使う
function main({ now }) {
  const at = now ? new Date(now) : new Date();
  const jst = new Date(at.getTime() + JST_OFFSET_MS);
  const today = jst.toISOString().slice(0, 10);
  const hour = jst.getUTCHours();
  const minute = jst.getUTCMinutes();

  const businessDay = isBusinessDay(today);
  const businessHours = businessDay && hour >= OPEN_HOUR && hour < CLOSE_HOUR;
  const shipDate = businessDay && hour < SHIP_CUTOFF_HOUR ? today : nextBusinessDay(today);
  // 窓口が次に開く日：営業日の開店前なら今日、それ以外は次の営業日
  const nextOpen = businessDay && hour < OPEN_HOUR ? today : nextBusinessDay(today);

  const year = today.slice(0, 4);
  const time = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
  const lines = [
    "現在の日時：" + year + "年" + label(today) + time + "（日本時間）",
    businessHours
      ? "お問い合わせ窓口：営業時間内（平日10時〜18時）"
      : "お問い合わせ窓口：営業時間外。スタッフの対応は" + label(nextOpen) + "の10時以降",
    "今ご注文いただいた場合の発送日：" + label(shipDate) + (shipDate === today ? "（本日発送）" : ""),
    "お届けの目安：" +
      label(addDays(shipDate, 1)) +
      "。北海道・九州・沖縄・離島は" +
      label(addDays(shipDate, 2)) +
      "〜" +
      label(addDays(shipDate, 3)),
    "配達日を指定できる範囲：" + label(addDays(today, 3)) + "〜" + label(addDays(today, 14)),
  ];

  return {
    context: lines.join("\n"),
    after_hours: businessHours ? "no" : "yes",
    next_open_label: label(nextOpen),
    ship_date_label: label(shipDate),
  };
}
