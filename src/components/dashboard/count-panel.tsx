import type { ReactNode } from "react";
import { Legend } from "@/components/dashboard/legend";
import { Card } from "@/components/ui/card";
import { SERIES_LABELS } from "@/lib/dashboard";
import type { LabeledSplit } from "@/types/dashboard";

type Props = {
  title: string;
  note?: string;
  labelHeading: string;
  rows: LabeledSplit[];
  children: ReactNode;
};

export function CountPanel({
  title,
  note,
  labelHeading,
  rows,
  children,
}: Props) {
  const headings = [
    labelHeading,
    SERIES_LABELS.resolved,
    SERIES_LABELS.handedOff,
    "合計",
  ];

  return (
    <Card as="section" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold">{title}</h2>
          <Legend />
        </div>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">該当する会話はありません。</p>
      ) : (
        <>
          {children}
          <details className="text-sm">
            <summary className="cursor-pointer text-primary">表で見る</summary>
            {/* キーボードでもスクロールできるように、フォーカスできるようにする */}
            <div
              role="region"
              aria-label={`${title}の表`}
              tabIndex={0}
              className="max-h-72 overflow-auto pt-2"
            >
              <table className="w-full text-left tabular-nums">
                <thead className="sticky top-0 bg-card text-muted-foreground">
                  <tr>
                    {headings.map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="py-1 pr-4 font-medium"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ label, resolved, handedOff }) => (
                    <tr key={label} className="border-t border-border/60">
                      <th scope="row" className="py-1 pr-4 font-normal">
                        {label}
                      </th>
                      {[resolved, handedOff, resolved + handedOff].map(
                        (count, index) => (
                          <td key={headings[index + 1]} className="py-1 pr-4">
                            {count}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Card>
  );
}
