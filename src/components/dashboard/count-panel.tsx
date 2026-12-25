import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CountTable } from "@/components/dashboard/count-table";
import { Legend } from "@/components/dashboard/legend";
import { Section } from "@/components/layout/section";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { LabeledSplit } from "@/types/dashboard";

type Props = {
  id: string;
  title: string;
  note?: string;
  labelHeading: string;
  rows: LabeledSplit[];
  className?: string;
  children: ReactNode;
};

export function CountPanel({
  id,
  title,
  note,
  labelHeading,
  rows,
  className,
  children,
}: Props) {
  return (
    <Section id={id} title={title} className={className}>
      <Card className="grow">
        <CardContent className="flex flex-col gap-4">
          {note && <p className="text-muted-foreground">{note}</p>}
          <Legend />
          {rows.length === 0 ? (
            <p className="text-muted-foreground">該当する会話はありません。</p>
          ) : (
            <>
              {children}
              <Collapsible className="flex flex-col items-start gap-2">
                <CollapsibleTrigger
                  className={cn(buttonVariants({ variant: "link" }), "px-0")}
                >
                  表で見る
                  <ChevronDownIcon
                    aria-hidden="true"
                    className="group-data-panel-open/button:rotate-180"
                  />
                </CollapsibleTrigger>
                <CollapsibleContent className="w-full">
                  <CountTable
                    title={title}
                    labelHeading={labelHeading}
                    rows={rows}
                  />
                </CollapsibleContent>
              </Collapsible>
            </>
          )}
        </CardContent>
      </Card>
    </Section>
  );
}
