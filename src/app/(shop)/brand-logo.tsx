import type { CSSProperties } from "react";

// ブランドごとのロゴの書き方。同じ書体（Archivo）の幅と太さを変えて、ブランドの性格を出す
// PLAINFOLD：標準の幅、LOFTWIDE：横に広く太い、PETALUNE：細く華奢、RIVETWOOD：幅を詰めた極太
const STYLE: Record<string, CSSProperties> = {
  PF: {
    fontVariationSettings: '"wdth" 100, "wght" 600',
    letterSpacing: "0.12em",
  },
  LW: {
    fontVariationSettings: '"wdth" 125, "wght" 800',
    letterSpacing: "0.02em",
  },
  PT: {
    fontVariationSettings: '"wdth" 75, "wght" 300',
    letterSpacing: "0.2em",
  },
  RW: {
    fontVariationSettings: '"wdth" 62, "wght" 900',
    letterSpacing: "0.04em",
  },
};

export function BrandLogo({
  brandId,
  name,
  className,
}: {
  brandId: string;
  name: string;
  className?: string;
}) {
  return (
    <span className={`font-display ${className ?? ""}`} style={STYLE[brandId]}>
      {name}
    </span>
  );
}
