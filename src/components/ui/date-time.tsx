import { formatDateTime } from "@/lib/format";

export function DateTime({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} className="tabular-nums">
      {formatDateTime(iso)}
    </time>
  );
}
