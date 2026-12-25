import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SERIES_LABELS } from "@/lib/dashboard";
import type { LabeledSplit } from "@/types/dashboard";

type Props = { title: string; labelHeading: string; rows: LabeledSplit[] };

export function CountTable({ title, labelHeading, rows }: Props) {
  const headings = [
    labelHeading,
    SERIES_LABELS.resolved,
    SERIES_LABELS.handedOff,
    "合計",
  ];

  return (
    // キーボードでもスクロールできるように、フォーカスできるようにする
    <div
      role="region"
      aria-label={`${title}の表`}
      tabIndex={0}
      className="max-h-72 overflow-auto"
    >
      {/* Tableは自分でもスクロールの枠を持ち、見出しの行を固定できなくなるので使わない */}
      <table className="w-full text-sm tabular-nums">
        <TableHeader className="sticky top-0 bg-card">
          <TableRow>
            {headings.map((heading) => (
              <TableHead
                key={heading}
                scope="col"
                className="text-muted-foreground"
              >
                {heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ label, resolved, handedOff }) => (
            <TableRow key={label}>
              <TableHead scope="row" className="h-auto font-normal">
                {label}
              </TableHead>
              {[resolved, handedOff, resolved + handedOff].map(
                (count, index) => (
                  <TableCell key={headings[index + 1]} className="py-1.5">
                    {count}
                  </TableCell>
                ),
              )}
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
  );
}
