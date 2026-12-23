import { SERIES_LABELS } from "@/lib/dashboard";

/** 積み上げる順（下から） */
export const SERIES = [
  {
    key: "resolved",
    label: SERIES_LABELS.resolved,
    dotClass: "bg-chart-1",
    color: "var(--color-chart-1)",
  },
  {
    key: "handedOff",
    label: SERIES_LABELS.handedOff,
    dotClass: "bg-chart-2",
    color: "var(--color-chart-2)",
  },
] as const;
