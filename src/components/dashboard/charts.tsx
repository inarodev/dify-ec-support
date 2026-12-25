"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/dashboard/chart-tooltip";
import { SERIES } from "@/components/dashboard/series";
import { CLOSE_HOUR, OPEN_HOUR } from "@/lib/business-days";
import type { Dashboard, LabeledSplit } from "@/types/dashboard";

const AXIS_TICK = { fill: "var(--color-muted-foreground)", fontSize: 12 };
const AXIS_LINE = { stroke: "var(--color-border)" };
const GRID = { stroke: "var(--color-border)", strokeDasharray: "2 4" };
const CURSOR = { fill: "var(--color-accent)", opacity: 0.5 };

type Radius = [number, number, number, number];
const ROUND_TOP: Radius = [4, 4, 0, 0];
const ROUND_RIGHT: Radius = [0, 4, 4, 0];

function StackedBars({ endRadius }: { endRadius: Radius }) {
  return SERIES.map(({ key, label, color }, index) => (
    <Bar
      key={key}
      dataKey={key}
      name={label}
      stackId="total"
      fill={color}
      // 背景と同じ色の線で、2色の間にすき間を空ける
      stroke="var(--color-card)"
      strokeWidth={2}
      radius={index === SERIES.length - 1 ? endRadius : 0}
      isAnimationActive={false}
    />
  ));
}

export function DailyChart({ data }: { data: LabeledSplit[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart
        aria-label="日別の件数のグラフ"
        data={data}
        margin={{ top: 8, right: 8, bottom: 0, left: -16 }}
        barCategoryGap={2}
      >
        <CartesianGrid vertical={false} {...GRID} />
        <XAxis
          dataKey="label"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={AXIS_LINE}
          interval={4}
        />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <Tooltip content={ChartTooltip} cursor={CURSOR} />
        <StackedBars endRadius={ROUND_TOP} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HourlyChart({ data }: { data: Dashboard["hourly"] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart
        aria-label="時間帯別の件数のグラフ"
        data={data}
        margin={{ top: 24, right: 8, bottom: 0, left: -16 }}
        barCategoryGap={2}
      >
        {/* 横軸は「何時台」なので、18時に閉まるなら17時台までにする */}
        <ReferenceArea
          x1={OPEN_HOUR}
          x2={CLOSE_HOUR - 1}
          fill="var(--color-accent)"
          fillOpacity={0.7}
          label={{
            value: `窓口の営業時間（平日${OPEN_HOUR}〜${CLOSE_HOUR}時）`,
            position: "insideTop",
            dy: -20,
            ...AXIS_TICK,
          }}
        />
        <CartesianGrid vertical={false} {...GRID} />
        <XAxis
          dataKey="hour"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={AXIS_LINE}
          interval={2}
        />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <Tooltip
          content={ChartTooltip}
          cursor={CURSOR}
          labelFormatter={(hour) => `${hour}時台`}
        />
        <StackedBars endRadius={ROUND_TOP} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryChart({ data }: { data: LabeledSplit[] }) {
  return (
    <ResponsiveContainer
      width="100%"
      height={Math.max(160, data.length * 30 + 20)}
    >
      <BarChart
        aria-label="分類別の件数のグラフ"
        data={data}
        layout="vertical"
        margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
        barCategoryGap={6}
      >
        <CartesianGrid horizontal={false} {...GRID} />
        <XAxis
          type="number"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <YAxis
          type="category"
          dataKey="label"
          tick={{ ...AXIS_TICK, fill: "var(--color-foreground)" }}
          tickLine={false}
          axisLine={false}
          width={148}
          interval={0}
        />
        <Tooltip content={ChartTooltip} cursor={CURSOR} />
        <StackedBars endRadius={ROUND_RIGHT} />
      </BarChart>
    </ResponsiveContainer>
  );
}
