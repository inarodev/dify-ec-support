import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";

type Props = {
  id: string;
  title: string;
  /** 見出しの横に小さく添える文 */
  note?: string;
  children: ReactNode;
};

export function Section({ id, title, note, children }: Props) {
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-16 pt-16 md:pt-20"
    >
      <Container className="flex flex-col gap-6">
        <h2
          id={headingId}
          className="flex items-baseline gap-3 text-2xl font-bold"
        >
          {title}
          {note && (
            <span className="text-sm font-normal text-muted-foreground">
              {note}
            </span>
          )}
        </h2>
        {children}
      </Container>
    </section>
  );
}
