import type { Metadata } from "next";
import { requireStaff } from "@/lib/admin/auth";
import { loadDashboard } from "@/lib/admin/inquiry-store";
import { formatDateJa } from "@/lib/business-days";
import { SERIES_LABELS, type Split } from "@/lib/dashboard";
import { DEMO_DAYS } from "@/lib/dummy-data";
import {
  CategoryChart,
  DailyChart,
  HourlyChart,
  Legend,
} from "@/app/admin/(staff)/dashboard/charts";

export const metadata: Metadata = { title: "ダッシュボード" };

const percent = (n: number, total: number) =>
  total === 0 ? 0 : Math.round((n / total) * 100);

/** グラフを入れる枠。見出しと凡例、グラフ、表で見る（色やグラフが見えなくても数字を読めるようにする） */
function Panel(props: {
  title: string;
  note?: string;
  children: React.ReactNode;
  table: { head: string[]; rows: (string | number)[][] };
}) {
  return (
    <section className="rounded-md border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold">{props.title}</h2>
        <Legend />
      </div>
      {props.note && <p className="mt-1 text-sm text-ink-soft">{props.note}</p>}
      <div className="mt-4">{props.children}</div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-indigo">表で見る</summary>
        {/* 表が長いと枠の中でスクロールする。キーボードでもスクロールできるよう、枠にフォーカスできるようにして名前を付ける */}
        <div
          className="mt-2 max-h-72 overflow-auto"
          tabIndex={0}
          role="region"
          aria-label={`${props.title}の表`}
        >
          <table className="tabular w-full text-left">
            <thead className="sticky top-0 bg-surface text-ink-soft">
              <tr>
                {props.table.head.map((h) => (
                  <th key={h} scope="col" className="py-1 pr-4 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {props.table.rows.map((row) => (
                <tr key={String(row[0])} className="border-t border-line/60">
                  {row.map((cell, i) => (
                    <td key={i} className="py-1 pr-4">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export default async function DashboardPage() {
  await requireStaff();
  const d = await loadDashboard(new Date());
  const botRate = percent(d.resolved, d.total);
  const splitRow = (label: string | number, s: Split) => [
    label,
    s.resolved,
    s.handedOff,
    s.resolved + s.handedOff,
  ];
  const head = ["", SERIES_LABELS.resolved, SERIES_LABELS.handedOff, "合計"];

  return (
    <>
      <h1 className="text-2xl font-bold">ダッシュボード</h1>
      <p className="mt-1 text-sm text-ink-soft">
        直近{DEMO_DAYS}日（{formatDateJa(d.from)}〜{formatDateJa(d.to)}
        ）のボットの会話<span className="tabular">{d.total}</span>件
      </p>

      {/* いちばん見せたい数字：ボットだけで解決できた割合。2つに分けた帯で、引き継ぎとの比も見せる */}
      <section
        className="mt-6 rounded-md border border-line bg-surface p-5"
        aria-labelledby="share-heading"
      >
        <h2 id="share-heading" className="font-bold">
          ボットだけで解決できた割合
        </h2>
        {d.total === 0 ? (
          <p className="mt-3 text-ink-soft">
            まだ会話がありません。デモのページからボットに話しかけると、ここに出ます。
          </p>
        ) : (
          <>
            <p className="tabular mt-2 text-4xl font-bold">
              {botRate}
              <span className="ml-1 text-xl">%</span>
            </p>
            <div
              className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded"
              aria-hidden
            >
              <div
                style={{
                  width: `${botRate}%`,
                  background: "var(--color-series-bot)",
                }}
              />
              <div
                className="flex-1"
                style={{ background: "var(--color-series-staff)" }}
              />
            </div>
            <dl className="tabular mt-3 flex flex-wrap gap-x-8 gap-y-1 text-sm">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block size-2.5 rounded-sm bg-series-bot"
                  aria-hidden
                />
                <dt className="text-ink-soft">{SERIES_LABELS.resolved}</dt>
                <dd className="font-medium">
                  {d.resolved}件（{botRate}%）
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block size-2.5 rounded-sm bg-series-staff"
                  aria-hidden
                />
                <dt className="text-ink-soft">{SERIES_LABELS.handedOff}</dt>
                <dd className="font-medium">
                  {d.handedOff}件（{100 - botRate}%）
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="text-ink-soft">うち営業時間外に始まった会話</dt>
                <dd className="font-medium">
                  {d.afterHours}件（{percent(d.afterHours, d.total)}%）
                </dd>
              </div>
            </dl>
          </>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel
          title="日別の件数"
          table={{
            head: ["日付", ...head.slice(1)],
            rows: d.daily.map((x) => splitRow(x.label, x)),
          }}
        >
          <DailyChart data={d.daily} />
        </Panel>
        <Panel
          title="時間帯別の件数"
          note="窓口が閉まっている時間も、ボットが受け付けています。"
          table={{
            head: ["時台", ...head.slice(1)],
            rows: d.hourly.map((x) => splitRow(`${x.hour}時`, x)),
          }}
        >
          <HourlyChart data={d.hourly} />
        </Panel>
        <div className="lg:col-span-2">
          <Panel
            title="分類別の件数"
            note="FAQや商品相談はボットだけで答え、注文の変更や誤配送などはスタッフに引き継ぎます。"
            table={{
              head: ["分類", ...head.slice(1)],
              rows: d.byCategory.map((x) => splitRow(x.label, x)),
            }}
          >
            <CategoryChart data={d.byCategory} />
          </Panel>
        </div>
      </div>
    </>
  );
}
