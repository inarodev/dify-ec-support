import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime } from "@/lib/admin/format";
import { listInquiries } from "@/lib/admin/inquiry-store";
import { requireStaff } from "@/lib/admin/auth";
import { categoryLabel } from "@/lib/categories";
import {
  compareForList,
  CONTACT_METHODS,
  STATUSES,
  type Status,
  urgencyOf,
} from "@/lib/inquiry-status";
import { DueLabel } from "@/app/admin/(staff)/due-label";
import { StatusBadge } from "@/app/admin/(staff)/status-badge";

export const metadata: Metadata = { title: "問い合わせ" };

// 絞り込みのタブ。最初は「対応が必要なもの」（対応済み以外）を出す
const FILTERS = [
  { key: "active", label: "対応が必要", match: (s: Status) => s !== "done" },
  { key: "open", label: STATUSES.open, match: (s: Status) => s === "open" },
  {
    key: "in_progress",
    label: STATUSES.in_progress,
    match: (s: Status) => s === "in_progress",
  },
  {
    key: "on_hold",
    label: STATUSES.on_hold,
    match: (s: Status) => s === "on_hold",
  },
  { key: "done", label: STATUSES.done, match: (s: Status) => s === "done" },
  { key: "all", label: "すべて", match: () => true },
] as const;

export default async function InquiriesPage({
  searchParams,
}: PageProps<"/admin/inquiries">) {
  await requireStaff();
  const { status } = await searchParams;
  const filter = FILTERS.find((f) => f.key === status) ?? FILTERS[0];

  const now = new Date();
  const all = await listInquiries();
  const rows = all
    .filter((q) => filter.match(q.status))
    .sort(compareForList)
    .map((q) => ({ ...q, urgency: urgencyOf(q, now) }));
  const overdue = all.filter(
    (q) => urgencyOf(q, now).level === "overdue",
  ).length;
  const heldTooLong = all.filter((q) => urgencyOf(q, now).heldTooLong).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold">問い合わせ</h1>
        {/* 急ぎのものを最初に伝える。0件なら出さない */}
        {(overdue > 0 || heldTooLong > 0) && (
          <p className="text-sm">
            {overdue > 0 && (
              <span className="font-medium text-selvedge">
                期限切れ{overdue}件
              </span>
            )}
            {overdue > 0 && heldTooLong > 0 && (
              <span className="mx-2 text-line">|</span>
            )}
            {heldTooLong > 0 && (
              <span className="font-medium text-ochre-deep">
                保留のまま期限が近い{heldTooLong}件
              </span>
            )}
          </p>
        )}
      </div>

      <nav
        className="mt-5 flex flex-wrap gap-2"
        aria-label="ステータスで絞り込む"
      >
        {FILTERS.map((f) => {
          const count = all.filter((q) => f.match(q.status)).length;
          const active = f.key === filter.key;
          return (
            <Link
              key={f.key}
              href={
                f.key === "active"
                  ? "/admin/inquiries"
                  : `/admin/inquiries?status=${f.key}`
              }
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1 text-sm ${
                active
                  ? "border-indigo bg-indigo text-white"
                  : "border-line bg-surface hover:border-indigo"
              }`}
            >
              {f.label}
              <span className="tabular ml-1.5 opacity-80">{count}</span>
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <p className="mt-10 text-ink-soft">
          この条件の問い合わせはありません。
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-md border border-line bg-surface">
          <table className="w-full min-w-[760px] text-sm">
            <caption className="sr-only">
              問い合わせの一覧（返答期限が近い順）
            </caption>
            <thead className="border-b border-line text-left whitespace-nowrap text-ink-soft">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  返答期限
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  受付番号
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  内容
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  お客さま
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  ステータス
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((q) => (
                <tr
                  key={q.id}
                  className={`border-b border-line/70 last:border-0 hover:bg-paper ${
                    // 期限切れは赤、期限が近いものは黄土色の線を左端に付ける
                    q.urgency.level === "overdue"
                      ? "shadow-[inset_4px_0_0_var(--color-selvedge)]"
                      : q.urgency.level === "soon"
                        ? "shadow-[inset_4px_0_0_var(--color-ochre)]"
                        : ""
                  }`}
                >
                  <td className="px-4 py-3 align-top">
                    <DueLabel dueAt={q.due_at} urgency={q.urgency} />
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <Link
                      href={`/admin/inquiries/${q.id}`}
                      className="tabular font-medium text-indigo underline-offset-4 hover:underline"
                    >
                      {q.id}
                    </Link>
                    <span className="tabular mt-0.5 block text-xs text-ink-soft">
                      受付 {formatDateTime(q.received_at)}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span className="text-xs text-ink-soft">
                      {categoryLabel(q.category)}
                      {q.priority === "high" && (
                        <span className="ml-2 font-medium text-selvedge">
                          優先
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block">{q.summary}</span>
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    {q.customer_name}
                    <span className="mt-0.5 block text-xs text-ink-soft">
                      {CONTACT_METHODS[q.contact_method]}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <StatusBadge status={q.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
