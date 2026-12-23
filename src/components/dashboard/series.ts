import { SERIES_LABELS } from "@/lib/dashboard";

/** 積み上げる順（下から） */
export const SERIES = [
  {
    key: "resolved",
    label: SERIES_LABELS.resolved,
    color: "var(--color-chart-1)",
  },
  {
    key: "handedOff",
    label: SERIES_LABELS.handedOff,
    color: "var(--color-chart-2)",
  },
] as const;
