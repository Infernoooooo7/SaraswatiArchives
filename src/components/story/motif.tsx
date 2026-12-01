import { cn } from "@/lib/utils";

/**
 * Block-print motifs, one per tradition, coloured with natural-dye tones
 * (indigo, madder, turmeric, iron black, henna). They stand in for stories
 * without photographs so nothing in the archive looks broken.
 */
const PALETTE: Record<string, { bg: string; fg: string }> = {
  folklore: { bg: "#232f7e", fg: "#f2b10d" },
  song: { bg: "#8e2c2a", fg: "#f4d9a8" },
  dance: { bg: "#e9a913", fg: "#1f2a6e" },
  festival: { bg: "#b32035", fg: "#f7d46a" },
  ritual: { bg: "#22223a", fg: "#e9a913" },
  craft: { bg: "#4b6a2e", fg: "#f2e3b3" },
  cuisine: { bg: "#c9661a", fg: "#fff3d6" },
  tradition: { bg: "#3949a8", fg: "#dce2ff" },
  other: { bg: "#4a5068", fg: "#e7eaf7" },
};

function Tile({ category, fg }: { category: string; fg: string }) {
  switch (category) {
    case "folklore": // lotus rosette
      return (
        <g fill={fg}>
          {Array.from({ length: 8 }, (_, i) => (
            <ellipse key={i} cx="20" cy="12" rx="2.6" ry="7" transform={`rotate(${i * 45} 20 20)`} opacity=".9" />
          ))}
          <circle cx="20" cy="20" r="2.4" />
          <circle cx="0" cy="0" r="1.4" />
          <circle cx="40" cy="0" r="1.4" />
          <circle cx="0" cy="40" r="1.4" />
          <circle cx="40" cy="40" r="1.4" />
        </g>
      );
    case "song": // leheriya waves
      return (
        <g fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round">
          <path d="M-5 10 Q5 2 15 10 T35 10 T55 10" />
          <path d="M-5 24 Q5 16 15 24 T35 24 T55 24" opacity=".7" />
          <path d="M-5 38 Q5 30 15 38 T35 38 T55 38" opacity=".45" />
        </g>
      );
    case "dance": // chevrons
      return (
        <g fill="none" stroke={fg} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M0 14 L10 6 L20 14 L30 6 L40 14" />
          <path d="M0 30 L10 22 L20 30 L30 22 L40 30" opacity=".6" />
        </g>
      );
    case "festival": // kolam dots and loops
      return (
        <g fill={fg}>
          {[10, 30].map((x) => [10, 30].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />))}
          <path d="M20 4 L36 20 L20 36 L4 20 Z" fill="none" stroke={fg} strokeWidth="1.4" opacity=".8" />
          <circle cx="20" cy="20" r="4" fill="none" stroke={fg} strokeWidth="1.4" />
        </g>
      );
    case "ritual": // diya flames in concentric rings
      return (
        <g fill="none" stroke={fg} strokeWidth="1.5">
          <circle cx="20" cy="20" r="14" opacity=".35" />
          <circle cx="20" cy="20" r="9" opacity=".6" />
          <path d="M20 12 C23 16 23 19 20 22 C17 19 17 16 20 12 Z" fill={fg} stroke="none" />
          <path d="M14 25 Q20 29 26 25" strokeLinecap="round" />
        </g>
      );
    case "craft": // ikat diamond
      return (
        <g fill={fg}>
          <path d="M20 4 L24 8 L22 8 L26 12 L24 12 L28 16 L20 24 L12 16 L16 12 L14 12 L18 8 L16 8 Z" opacity=".9" />
          <path d="M20 26 L24 30 L20 34 L16 30 Z" opacity=".6" />
        </g>
      );
    case "cuisine": // grains of rice
      return (
        <g fill={fg} opacity=".9">
          <ellipse cx="8" cy="8" rx="1.6" ry="4" transform="rotate(30 8 8)" />
          <ellipse cx="26" cy="12" rx="1.6" ry="4" transform="rotate(-40 26 12)" />
          <ellipse cx="16" cy="26" rx="1.6" ry="4" transform="rotate(70 16 26)" />
          <ellipse cx="34" cy="32" rx="1.6" ry="4" transform="rotate(10 34 32)" />
          <ellipse cx="4" cy="34" rx="1.6" ry="4" transform="rotate(-20 4 34)" />
        </g>
      );
    case "tradition": // jaali quatrefoils
      return (
        <g fill="none" stroke={fg} strokeWidth="1.6" opacity=".9">
          <circle cx="20" cy="12" r="8" />
          <circle cx="20" cy="28" r="8" />
          <circle cx="12" cy="20" r="8" />
          <circle cx="28" cy="20" r="8" />
        </g>
      );
    default: // block-print stripes
      return (
        <g fill={fg}>
          <rect x="0" y="6" width="40" height="3" opacity=".8" />
          {[5, 15, 25, 35].map((x) => (
            <circle key={x} cx={x} cy="22" r="2" opacity=".7" />
          ))}
          <rect x="0" y="33" width="40" height="1.5" opacity=".5" />
        </g>
      );
  }
}

/** Undyed cotton, the ground colour for the "inverted" variant. */
const COTTON = "#f3ead8";

function hash(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Two printings per tradition: dyed ground with a light motif, or the motif
 * printed in the dye colour on undyed cotton. The story id picks one, so
 * neighbouring stories of the same tradition don't look identical.
 */
export function motifColors(category: string, seed?: string) {
  const base = PALETTE[category] ?? PALETTE.other;
  if (seed && hash(seed) % 2 === 1) return { bg: COTTON, fg: base.bg };
  return base;
}

export function Motif({
  category,
  seed,
  className,
  scale = 1,
}: {
  category: string;
  seed: string;
  className?: string;
  scale?: number;
}) {
  const { bg, fg } = motifColors(category, seed);
  const id = `motif-${category}-${seed}`.replace(/[^\w-]/g, "");
  const size = 40 * scale;
  return (
    <svg
      aria-hidden="true"
      className={cn("block size-full", className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <g transform={`scale(${scale})`}>
            <Tile category={category} fg={fg} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={bg} />
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
