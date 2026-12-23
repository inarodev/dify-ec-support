import { useId } from "react";
import { shapeOf } from "@/components/home/garment-shapes";
import { isDark, swatchFill } from "@/lib/swatches";

type Props = {
  productId: string;
  color: string;
  /** 読み上げ用の説明 */
  label: string;
  className?: string;
};

export function Garment({ productId, color, label, className }: Props) {
  const patternId = useId();
  const shape = shapeOf(productId);
  const { base, check } = swatchFill(color);
  const fill = check ? `url(#${patternId})` : base;
  // 白い服でも背景から浮くように、明るい色の輪郭は文字の紺に寄せる
  const outline = isDark(base)
    ? `color-mix(in oklab, ${base} 70%, black)`
    : `color-mix(in oklab, ${base} 55%, var(--color-foreground))`;
  // 暗い服に暗い線だと、縫い目が見えない
  const detail = isDark(base)
    ? "color-mix(in srgb, white 30%, transparent)"
    : "color-mix(in srgb, var(--color-foreground) 30%, transparent)";

  return (
    <svg
      viewBox="0 0 200 240"
      role="img"
      aria-label={label}
      className={className}
    >
      {check && (
        <defs>
          <pattern
            id={patternId}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <rect width="16" height="16" fill={base} />
            <rect width="16" height="6" fill={check} opacity="0.6" />
            <rect width="6" height="16" fill={check} opacity="0.6" />
          </pattern>
        </defs>
      )}
      <g
        strokeLinejoin="round"
        strokeLinecap="round"
        className="drop-shadow-md"
      >
        {shape.strap && (
          <path
            d={shape.strap}
            fill="none"
            strokeWidth="7"
            style={{ stroke: outline }}
          />
        )}
        {/* non-scaling-strokeで、イラストの大きさによらず線の太さをそろえる */}
        {[shape.body, ...(shape.parts ?? [])].map((d) => (
          <path
            key={d}
            d={d}
            fill={fill}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            style={{ stroke: outline }}
          />
        ))}
        {shape.lines?.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            style={{ stroke: detail }}
          />
        ))}
        {shape.dots?.map(([cx, cy]) => (
          <circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r="2.5"
            style={{ fill: detail }}
          />
        ))}
      </g>
    </svg>
  );
}
