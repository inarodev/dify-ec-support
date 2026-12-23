// APIの結合テストで共通に使う処理。
// 動いている開発サーバー（next dev）にHTTPでリクエストを送り、ローカルのD1を読んで結果を確かめる。
// 実行：npm run test:api（API_SECRETは.dev.varsから環境変数で渡される）
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

const ROOT = join(import.meta.dirname, "../../..");

export const BASE_URL = (
  process.env.BASE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

// テストはデータを書き込み、D1の確認もローカルだけで行う。本番に送らないよう、ローカル以外のURLは止める
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
if (!LOCAL_HOSTS.includes(new URL(BASE_URL).hostname)) {
  throw new Error(
    `BASE_URLはローカルのURLにしてください（今のホスト：${new URL(BASE_URL).hostname}）`,
  );
}

const secret = process.env.API_SECRET;
if (!secret) {
  throw new Error(
    "API_SECRETが読めません。npm run test:apiで実行してください（.dev.varsから読みます）",
  );
}

/**
 * テストで作るデータの目印。会話IDをこれで始めるので、あとでD1から見分けられる。
 * 実行のたびに変える（会話ログは同じ会話IDだと上書きされ、回数が前回から続いてしまうため）
 */
export const RUN_ID = `apitest-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}-${Math.random().toString(36).slice(2, 6)}`;

export function testConversationId(label: string): string {
  return `${RUN_ID}-${label}`;
}

/** valid：正しいシークレット、wrong：違うシークレット、none：Authorizationなし、basic：Bearerでない形式 */
export type Auth = "valid" | "wrong" | "none" | "basic";

function authHeaders(auth: Auth): Record<string, string> {
  switch (auth) {
    case "valid":
      return { Authorization: `Bearer ${secret}` };
    case "wrong":
      // 正しいシークレットの末尾に1文字足す（必ず別の値になる）
      return { Authorization: `Bearer ${secret}x` };
    case "basic":
      return { Authorization: `Basic ${secret}` };
    case "none":
      return {};
  }
}

export type ApiResult<T> = { status: number; body: T };

async function send<T>(path: string, init: RequestInit): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, init);
  } catch (error) {
    throw new Error(
      `${BASE_URL}に接続できません。開発サーバー（npm run dev）が動いているか確認してください`,
      {
        cause: error,
      },
    );
  }
  const text = await response.text();
  // JSONでない返事（Next.jsのエラーページなど）も、失敗の理由がわかるように文字列のまま返す
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  // 型はテストの側で指定する（中身は各テストのassertで確かめる）
  return { status: response.status, body: body as T };
}

/** GETで呼ぶ。paramsはクエリ文字列にする */
export function getApi<T = unknown>(
  path: string,
  params: Record<string, string>,
  auth: Auth = "valid",
) {
  return send<T>(`${path}?${new URLSearchParams(params)}`, {
    headers: authHeaders(auth),
  });
}

/** POSTでJSONを送る。bodyが文字列ならそのまま送る（JSONでない本文のテスト用） */
export function postApi<T = unknown>(
  path: string,
  body: unknown,
  auth: Auth = "valid",
) {
  return send<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(auth) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** 400のときの形：{ error: 文字列, details: [{ field, message }] } */
export type ErrorBody = {
  error: string;
  details?: { field: string; message: string }[];
};

/** 401で、本文が{"error":"unauthorized"}であること（docs/api.mdの共通の項） */
export function assertUnauthorized(result: ApiResult<unknown>) {
  assert.equal(result.status, 401);
  assert.deepEqual(result.body, { error: "unauthorized" });
}

/**
 * 400で、detailsに「どの項目がなぜだめか」が入っていること。
 * fieldsを渡したときは、その項目がすべてdetailsに入っているかも確かめる
 */
export function assertBadRequest(
  result: ApiResult<unknown>,
  fields: string[] = [],
) {
  assert.equal(
    result.status,
    400,
    `400のはずが${result.status}：${JSON.stringify(result.body)}`,
  );
  const body = result.body as ErrorBody;
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.ok(Array.isArray(body.details), "detailsが配列ではありません");
  for (const detail of body.details) {
    assert.equal(typeof detail.field, "string");
    assert.equal(typeof detail.message, "string");
    assert.ok(detail.message.length > 0, "理由（message）が空です");
  }
  const got = body.details.map((d) => d.field);
  for (const field of fields) {
    assert.ok(
      got.includes(field),
      `detailsに${field}がありません（あるのは${got.join("、") || "なし"}）`,
    );
  }
}

/** UTCのISO 8601（例：2026-12-16T02:00:00.000Z）の形 */
export const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const execFileAsync = promisify(execFile);

/**
 * ローカルのD1をSELECTで読む（wrangler d1 execute --local）。
 * 読み取りだけに限り、--remoteは付けない（本番のDBには触らない）
 */
export async function queryLocalD1<T>(sql: string): Promise<T[]> {
  if (!/^\s*SELECT\b/i.test(sql))
    throw new Error("queryLocalD1はSELECTだけを実行できます");
  const { stdout } = await execFileAsync(
    "npx",
    ["wrangler", "d1", "execute", "DB", "--local", "--json", "--command", sql],
    { cwd: ROOT, maxBuffer: 10 * 1024 * 1024 },
  );
  // 念のため、JSONの始まり（[）より前に何か出ていても読み飛ばす
  const parsed = JSON.parse(stdout.slice(stdout.indexOf("["))) as {
    results: T[];
  }[];
  return parsed[0].results;
}

/** SQLの文字列リテラルにする（'を''に重ねる） */
export function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

// ---- 返答期限の期待値（docs/api.mdのルールから、実装とは別に計算する） ----

const holidays = JSON.parse(
  readFileSync(join(ROOT, "src/data/holidays.json"), "utf8"),
) as {
  closedDays: { date: string }[];
};
const closedDates = new Set(holidays.closedDays.map((d) => d.date));
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 日本時間の日付（YYYY-MM-DD）と時 */
export function jstParts(iso: string): { dateKey: string; hour: number } {
  const jst = new Date(Date.parse(iso) + JST_OFFSET_MS);
  return { dateKey: jst.toISOString().slice(0, 10), hour: jst.getUTCHours() };
}

function weekday(dateKey: string): number {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

/** 営業日：土日と、data/holidays.jsonの休業日（祝日・年末年始）以外 */
function isBusinessDay(dateKey: string): boolean {
  return (
    weekday(dateKey) !== 0 &&
    weekday(dateKey) !== 6 &&
    !closedDates.has(dateKey)
  );
}

function nextDay(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export type ExpectedDue = {
  sameDay: boolean;
  dueAt: string;
  /** 「12月21日（月）」の形 */
  dateLabel: string;
  afterHours: boolean;
};

/**
 * 受け付けた日時から、仕様どおりの返答期限を出す。
 * - 営業日の16時より前の受付は当日中、それ以降と休業日は翌営業日中（その日の18時）
 * - 営業時間（平日10〜18時、休業日を除く）の外なら営業時間外
 */
export function expectedDue(receivedAt: string): ExpectedDue {
  const { dateKey, hour } = jstParts(receivedAt);
  const sameDay = isBusinessDay(dateKey) && hour < 16;
  let due = dateKey;
  if (!sameDay) {
    do {
      due = nextDay(due);
    } while (!isBusinessDay(due));
  }
  const [, month, day] = due.split("-").map(Number);
  return {
    sameDay,
    dueAt: new Date(Date.parse(`${due}T18:00:00+09:00`)).toISOString(),
    dateLabel: `${month}月${day}日（${WEEKDAYS[weekday(due)]}）`,
    afterHours: !(isBusinessDay(dateKey) && hour >= 10 && hour < 18),
  };
}
