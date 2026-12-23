import { cn } from "@/lib/utils";

// 同じ書体の幅と太さを変えて、ブランドの性格を描き分ける
const STYLES: Record<string, string> = {
  PF: "font-semibold tracking-[0.12em]",
  LW: "font-extrabold font-stretch-expanded tracking-[0.02em]",
  PT: "font-light font-stretch-condensed tracking-[0.2em]",
  RW: "font-black font-stretch-extra-condensed tracking-[0.04em]",
};

type Props = { brandId: string; name: string; className?: string };

export function BrandLogo({ brandId, name, className }: Props) {
  return (
    <span className={cn("font-display", STYLES[brandId], className)}>
      {name}
    </span>
  );
}
