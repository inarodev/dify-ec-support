import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import holidays from "@/data/holidays.json";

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

/** 会話ログは同じ会話IDだと上書きされ、回数が前回から続くので、実行のたびに変える */
export const RUN_ID = `apitest-${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}-${Math.random().toString(36).slice(2, 6)}`;

export function testConversationId(label: string): string {
  return `${RUN_ID}-${label}`;
}

export type Auth = "valid" | "wrong" | "none" | "basic";

function authHeaders(auth: Auth): Record<string, string> {
  switch (auth) {
    case "valid":
      return { Authorization: `Bearer ${secret}` };
    case "wrong":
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
  // 中身は各テストのassertで確かめるので、型はasでテストの側の指定に合わせる
  return { status: response.status, body: body as T };
}

export function getApi<T = unknown>(
  path: string,
  params: Record<string, string>,
  auth: Auth = "valid",
) {
  return send<T>(`${path}?${new URLSearchParams(params)}`, {
    headers: authHeaders(auth),
  });
}

/** JSONでない本文も試せるように、文字列はそのまま送る */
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

export type ErrorBody = {
  error: string;
  details?: { field: string; message: string }[];
};

export function assertUnauthorized(result: ApiResult<unknown>) {
  assert.equal(result.status, 401);
  assert.deepEqual(result.body, { error: "unauthorized" });
}

export function assertBadRequest(
  result: ApiResult<unknown>,
  fields: string[] = [],
) {
  assert.equal(
    result.status,
    400,
    `400のはずが${result.status}：${JSON.stringify(result.body)}`,
  );
  // 形はこの下で確かめる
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

export const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const execFileAsync = promisify(execFile);

/** 本番のDBに触らないよう、--remoteは付けず、SELECTだけに限る */
export async function queryLocalD1<T>(sql: string): Promise<T[]> {
  if (!/^\s*SELECT\b/i.test(sql)) {
    throw new Error("queryLocalD1はSELECTだけを実行できます");
  }
  const { stdout } = await execFileAsync(
    "npx",
    ["wrangler", "d1", "execute", "DB", "--local", "--json", "--command", sql],
    { cwd: ROOT, maxBuffer: 10 * 1024 * 1024 },
  );
  // JSONより前に、wranglerのお知らせが出ることがある
  const [{ results }] = JSON.parse(stdout.slice(stdout.indexOf("[")));
  return results;
}

export function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

// 返答期限の期待値は、実装を使わず、docs/api.mdのルールから計算する

const closedDates = new Set(holidays.closedDays.map((d) => d.date));
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

export function jstParts(iso: string): { dateKey: string; hour: number } {
  const jst = new Date(Date.parse(iso) + JST_OFFSET_MS);
  return { dateKey: jst.toISOString().slice(0, 10), hour: jst.getUTCHours() };
}

function weekday(dateKey: string): number {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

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
  dateLabel: string;
  afterHours: boolean;
};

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
