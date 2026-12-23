import { isDark, swatchFill } from "@/lib/swatches";

/*
 * 商品のイラスト（写真の代わり）。服を平置きした形を、200×240の枠にSVGで描く。
 * body：服の形（色で塗る）、parts：上に重ねる部品（襟・リブなど、同じ色で塗る）、
 * lines：縫い目や折り目の線、dots：ボタン、strap：バッグの持ち手（線だけ）
 */
interface Shape {
  body: string;
  parts?: string[];
  lines?: string[];
  dots?: [number, number][];
  strap?: string;
}

const SHIRT_BODY =
  "M54 40 L84 30 L116 30 L146 40 L178 186 L160 192 L146 92 L146 208 Q100 222 54 208 L54 92 L40 192 L22 186 Z";
const SHIRT_COLLAR = [
  "M84 30 L100 50 L88 62 L72 40 Z",
  "M116 30 L100 50 L112 62 L128 40 Z",
];
const SHIRT_CUFFS = ["M175 172 L158 178", "M25 172 L42 178"];
const SHIRT_BUTTONS: [number, number][] = [
  [100, 68],
  [100, 98],
  [100, 128],
  [100, 158],
  [100, 188],
];

const SHAPES = {
  tee: {
    body: "M82 30 Q100 46 118 30 L150 38 L182 72 L164 88 L150 80 L150 212 L50 212 L50 80 L36 88 L18 72 L50 38 Z",
    lines: ["M78 31 Q100 54 122 31", "M50 204 L150 204"],
  },
  bigTee: {
    body: "M78 28 Q100 46 122 28 L160 38 L192 86 L170 100 L160 92 L160 214 L40 214 L40 92 L30 100 L8 86 L40 38 Z",
    lines: ["M74 30 Q100 56 126 30", "M40 206 L160 206"],
  },
  ribTee: {
    body: "M84 32 Q100 46 116 32 L142 38 L166 64 L154 76 L142 70 L142 206 L58 206 L58 70 L46 76 L34 64 L58 38 Z",
    lines: [
      "M80 33 Q100 52 120 33",
      ...[70, 82, 94, 106, 118, 130].map((x) => `M${x} 60 L${x} 202`),
    ],
  },
  shirt: {
    body: SHIRT_BODY,
    parts: SHIRT_COLLAR,
    lines: [
      "M100 50 L100 214",
      "M114 70 L136 70 L136 94 L114 94 Z",
      ...SHIRT_CUFFS,
    ],
    dots: SHIRT_BUTTONS,
  },
  flannel: {
    body: SHIRT_BODY,
    parts: SHIRT_COLLAR,
    lines: [
      "M100 50 L100 214",
      "M64 70 L88 70 L88 96 L64 96 Z",
      "M64 78 L88 78",
      "M112 70 L136 70 L136 96 L112 96 Z",
      "M112 78 L136 78",
      ...SHIRT_CUFFS,
    ],
    dots: SHIRT_BUTTONS,
  },
  blouse: {
    body: "M64 36 Q100 60 136 36 L150 42 L182 178 L164 186 L148 98 L160 212 Q100 220 40 212 L52 98 L36 186 L18 178 L50 42 Z",
    lines: [
      "M61 38 Q100 66 139 38",
      "M84 54 L82 72",
      "M92 56 L91 76",
      "M100 57 L100 78",
      "M108 56 L109 76",
      "M116 54 L118 72",
      "M179 166 L162 174",
      "M21 166 L38 174",
    ],
  },
  knit: {
    body: "M78 34 Q100 52 122 34 L148 42 L178 188 L160 194 L148 96 L148 210 L52 210 L52 96 L40 194 L22 188 L52 42 Z",
    lines: [
      "M74 35 Q100 60 126 35",
      "M52 196 L148 196",
      "M175 174 L158 180",
      "M25 174 L42 180",
    ],
  },
  mockKnit: {
    body: "M80 32 Q100 44 120 32 L156 40 L186 186 L166 194 L156 100 L156 212 L44 212 L44 100 L34 194 L14 186 L44 40 Z",
    parts: ["M82 16 L118 16 L120 34 Q100 42 80 34 Z"],
    lines: [
      "M81 25 L119 25",
      "M44 198 L156 198",
      "M183 172 L164 180",
      "M17 172 L36 180",
      "M72 50 L72 196",
      "M100 44 L100 196",
      "M128 50 L128 196",
    ],
  },
  pantsTaper: {
    body: "M62 24 L138 24 L144 92 L130 226 L104 226 L100 100 L96 226 L70 226 L56 92 Z",
    lines: [
      "M62 36 L138 36",
      "M106 36 L106 74 Q105 82 100 86",
      "M66 38 L74 66",
      "M134 38 L126 66",
      "M120 100 L117 226",
      "M80 100 L83 226",
    ],
  },
  pantsWide: {
    body: "M60 24 L140 24 L150 96 L158 226 L106 226 L100 104 L94 226 L42 226 L50 96 Z",
    lines: [
      "M60 36 L140 36",
      "M106 36 L106 74 Q105 82 100 86",
      "M64 38 L72 68",
      "M136 38 L128 68",
      "M126 104 L132 226",
      "M74 104 L68 226",
    ],
  },
  pantsStraight: {
    body: "M64 24 L136 24 L142 92 L140 226 L106 226 L100 102 L94 226 L60 226 L58 92 Z",
    lines: [
      "M64 36 L136 36",
      "M106 36 L106 74 Q105 82 100 86",
      "M68 38 L74 64",
      "M132 38 L126 64",
      "M122 100 L123 226",
      "M78 100 L77 226",
    ],
  },
  painter: {
    body: "M60 24 L140 24 L146 92 L144 226 L106 226 L100 102 L94 226 L56 226 L54 92 Z",
    lines: [
      "M60 36 L140 36",
      "M106 36 L106 74 Q105 82 100 86",
      "M64 38 Q66 60 80 62",
      "M136 38 Q134 60 120 62",
      "M124 120 L138 120 L138 164 L124 164 Z",
    ],
  },
  skirt: {
    body: "M69 44 L131 44 L172 214 Q100 228 28 214 Z",
    parts: ["M70 28 L130 28 L131 44 L69 44 Z"],
    lines: ["M86 48 L66 218", "M100 48 L100 221", "M114 48 L134 218"],
  },
  coat: {
    body: "M56 42 L84 28 L116 28 L144 42 L176 176 L158 182 L144 98 L148 232 L52 232 L56 98 L42 182 L24 176 Z",
    parts: [
      "M84 28 L100 56 L90 66 L70 40 Z",
      "M116 28 L100 56 L110 66 L130 40 Z",
    ],
    lines: [
      "M104 60 L104 232",
      "M66 150 L72 176",
      "M134 150 L128 176",
      "M173 164 L156 170",
      "M27 164 L44 170",
    ],
  },
  jacket: {
    body: "M60 42 L82 32 Q100 50 118 32 L140 42 L168 178 L150 184 L140 98 L140 198 L60 198 L60 98 L50 184 L32 178 Z",
    lines: [
      "M78 34 Q100 58 122 34",
      "M100 41 L100 198",
      "M66 152 L90 152",
      "M110 152 L134 152",
      "M166 166 L149 172",
      "M34 166 L51 172",
    ],
  },
  blouson: {
    body: "M48 40 L82 28 L118 28 L152 40 L188 168 L166 178 L152 100 L154 186 L46 186 L48 100 L34 178 L12 168 Z",
    parts: [
      "M82 16 L118 16 L118 30 L82 30 Z",
      "M48 186 L152 186 L150 202 L50 202 Z",
    ],
    lines: [
      "M100 16 L100 202",
      "M48 72 L152 72",
      "M48 104 L152 104",
      "M47 136 L153 136",
      "M46 166 L154 166",
      "M24 126 L44 134",
      "M18 148 L40 156",
      "M176 126 L156 134",
      "M182 148 L160 156",
    ],
  },
  coverall: {
    body: "M54 40 L84 30 L116 30 L146 40 L176 184 L158 190 L146 94 L146 208 L54 208 L54 94 L42 190 L24 184 Z",
    parts: [
      "M84 30 L100 52 L86 66 L68 40 Z",
      "M116 30 L100 52 L114 66 L132 40 Z",
    ],
    lines: [
      "M100 52 L100 208",
      "M110 74 L134 74 L134 98 L110 98 Z",
      "M60 140 L88 140 L88 172 L60 172 Z",
      "M112 140 L140 140 L140 172 L112 172 Z",
      "M174 172 L157 178",
      "M26 172 L43 178",
    ],
    dots: [
      [100, 74],
      [100, 104],
      [100, 134],
      [100, 164],
      [100, 194],
    ],
  },
  shoulderBag: {
    strap: "M60 126 C60 20 140 20 140 126",
    body: "M42 118 L158 118 Q164 118 164 124 L164 206 Q164 216 154 216 L46 216 Q36 216 36 206 L36 124 Q36 118 42 118 Z",
    lines: ["M44 134 L156 134", "M130 134 L130 146"],
  },
  tote: {
    strap: "M72 106 C72 40 128 40 128 106",
    body: "M40 100 L160 100 L152 222 L48 222 Z",
    lines: ["M41 112 L159 112", "M47 206 L153 206"],
  },
  cap: {
    body: "M48 150 C48 56 152 56 152 150 Z",
    parts: ["M44 138 L156 138 L156 186 L44 186 Z"],
    lines: [
      "M100 70 L100 138",
      "M74 82 L70 138",
      "M126 82 L130 138",
      ...[56, 68, 80, 92, 104, 116, 128, 140].map((x) => `M${x} 142 L${x} 182`),
    ],
  },
} satisfies Record<string, Shape>;

// 商品ごとの形
const SHAPE_OF: Record<string, keyof typeof SHAPES> = {
  "PF-001": "tee",
  "PF-002": "shirt",
  "PF-003": "knit",
  "PF-004": "pantsTaper",
  "PF-005": "coat",
  "LW-001": "bigTee",
  "LW-002": "mockKnit",
  "LW-003": "pantsWide",
  "LW-004": "blouson",
  "LW-005": "shoulderBag",
  "PT-001": "ribTee",
  "PT-002": "blouse",
  "PT-003": "skirt",
  "PT-004": "pantsStraight",
  "PT-005": "jacket",
  "RW-001": "flannel",
  "RW-002": "painter",
  "RW-003": "coverall",
  "RW-004": "cap",
  "RW-005": "tote",
};

interface Props {
  productId: string;
  color: string;
  /** 読み上げ用の説明（商品名と色） */
  label: string;
  /** チェック柄の模様に付けるid。同じページに同じ商品が2つあっても混ざらないよう、呼び出し側で変える */
  uid: string;
  className?: string;
}

export function Garment({ productId, color, label, uid, className }: Props) {
  const shape: Shape = SHAPES[SHAPE_OF[productId] ?? "tee"];
  const { base, check } = swatchFill(color);
  const dark = isDark(base);
  const patternId = `check-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const fill = check ? `url(#${patternId})` : base;
  // 輪郭は服の色を少し暗くした線。白い服でも背景から浮くように、明るい色は紺に寄せる
  const outline = dark
    ? `color-mix(in oklab, ${base} 70%, black)`
    : `color-mix(in oklab, ${base} 55%, #1c2740)`;
  const detail = dark ? "rgb(255 255 255 / 0.3)" : "rgb(28 39 64 / 0.3)";
  // 線の太さは、イラストの大きさによらず画面上で同じにする（non-scaling-stroke）
  const stroke = { vectorEffect: "non-scaling-stroke" } as const;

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
        style={{ filter: "drop-shadow(0 6px 6px rgb(28 39 64 / 0.14))" }}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {shape.strap && (
          <path
            d={shape.strap}
            fill="none"
            strokeWidth="7"
            style={{ stroke: outline }}
          />
        )}
        <path
          d={shape.body}
          fill={fill}
          strokeWidth="2"
          style={{ stroke: outline, ...stroke }}
        />
        {shape.parts?.map((d) => (
          <path
            key={d}
            d={d}
            fill={fill}
            strokeWidth="2"
            style={{ stroke: outline, ...stroke }}
          />
        ))}
        {shape.lines?.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            strokeWidth="1"
            style={{ stroke: detail, ...stroke }}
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
