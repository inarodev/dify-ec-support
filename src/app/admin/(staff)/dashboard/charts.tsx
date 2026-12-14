"use client";

// ダッシュボードのグラフ（Recharts）。どのグラフも「ボットで解決」と「人に引き継ぎ」の2系列を積み上げる
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

type Split = { resolved: number; handedOff: number };

// 色はCSSの変数から使う（globals.cssで1か所にまとめるため）
const BOT = "var(--color-series-bot)";
const STAFF = "var(--color-series-staff)";
const INK_SOFT = "var(--color-ink-soft)";
const GRID = "var(--color-line)";
const SURFACE = "var(--color-surface)";

export const SERIES = [
  { key: "resolved", label: "ボットで解決", color: BOT },
  { key: "handedOff", label: "人に引き継ぎ", color: STAFF },
] as const;

export function Legend() {
  return (
    <ul className="flex gap-4 text-xs text-ink-soft">
      {SERIES.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

/** 当てた棒の内訳。数字は文字の色で書き、系列の色は横の印で示す */
function SplitTooltip({ active, payload, label, unit }: TooltipContentProps & { unit?: string }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]!.payload as Split;
  return (
    <div className="tabular rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-medium text-ink">
        {label}
        {unit}
      </p>
      {SERIES.map((s) => (
        <p key={s.key} className="flex items-center gap-1.5 text-ink">
          <span className="inline-block size-2 rounded-sm" style={{ background: s.color }} aria-hidden />
          {s.label}
          <span className="ml-auto pl-3 font-medium">{row[s.key]}件</span>
        </p>
      ))}
      <p className="mt-1 border-t border-line pt-1 text-ink-soft">
        合計<span className="float-right font-medium text-ink">{row.resolved + row.handedOff}件</span>
      </p>
    </div>
  );
}

// 積み上げの間に2pxのすき間を空け、いちばん上の端だけ4px丸める
const barProps = (key: "resolved" | "handedOff", top: boolean, vertical = false) => ({
  dataKey: key,
  stackId: "total",
  fill: key === "resolved" ? BOT : STAFF,
  stroke: SURFACE,
  strokeWidth: 2,
  radius: top ? (vertical ? ([0, 4, 4, 0] as [number, number, number, number]) : ([4, 4, 0, 0] as [number, number, number, number])) : 0,
  isAnimationActive: false,
});

const axisTick = { fill: INK_SOFT, fontSize: 11 };

export function DailyChart({ data }: { data: ({ label: string } & Split)[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="2 4" />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} interval={4} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip content={(props) => <SplitTooltip {...props} />} cursor={{ fill: "var(--color-chambray)", opacity: 0.5 }} />
        <Bar {...barProps("resolved", false)} name="ボットで解決" />
        <Bar {...barProps("handedOff", true)} name="人に引き継ぎ" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HourlyChart({ data }: { data: ({ hour: number } & Split)[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 24, right: 8, bottom: 0, left: -16 }} barCategoryGap={2}>
        {/* 窓口の営業時間（平日10時〜18時）に薄い色を敷く。それ以外は営業時間外 */}
        <ReferenceArea
          x1={10}
          x2={17}
          fill="var(--color-chambray)"
          fillOpacity={0.7}
          label={{ value: "窓口の営業時間（平日10〜18時）", position: "insideTop", fill: INK_SOFT, fontSize: 11, dy: -20 }}
        />
        <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="2 4" />
        <XAxis dataKey="hour" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} interval={2} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip content={(props) => <SplitTooltip {...props} unit="時台" />} cursor={{ fill: "var(--color-chambray)", opacity: 0.5 }} />
        <Bar {...barProps("resolved", false)} name="ボットで解決" />
        <Bar {...barProps("handedOff", true)} name="人に引き継ぎ" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryChart({ data }: { data: ({ label: string } & Split)[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 30 + 20)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap={6}>
        <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="2 4" />
        <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="label" tick={{ ...axisTick, fill: "var(--color-ink)" }} tickLine={false} axisLine={false} width={132} />
        <Tooltip content={(props) => <SplitTooltip {...props} />} cursor={{ fill: "var(--color-chambray)", opacity: 0.5 }} />
        <Bar {...barProps("resolved", false, true)} name="ボットで解決" />
        <Bar {...barProps("handedOff", true, true)} name="人に引き継ぎ" />
      </BarChart>
    </ResponsiveContainer>
  );
}
