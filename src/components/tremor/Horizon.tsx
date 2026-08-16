import { useMemo } from "react";
import type { Day } from "@/lib/garch";

interface Props {
  series: Day[];
  visibleCount: number;
  markerIndex?: number | null;
  height?: number;
}

const W = 1000;

export function Horizon({ series, visibleCount, markerIndex = null, height = 260 }: Props) {
  const H = height;

  const { linePath, areaPath, marker, glow } = useMemo(() => {
    const pts = series.slice(0, Math.max(2, visibleCount));
    const prices = series.map((d) => d.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const pad = (max - min) * 0.25 || 1;
    const lo = min - pad;
    const hi = max + pad;

    const x = (i: number) => (i / Math.max(1, series.length - 1)) * W;
    const y = (p: number) => H - ((p - lo) / (hi - lo)) * H;

    // Smooth Catmull-Rom-ish curve
    let d = `M ${x(0)} ${y(pts[0]?.price ?? 0)}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1]!;
      const cur = pts[i]!;
      const x0 = x(i - 1);
      const x1 = x(i);
      const cx = (x0 + x1) / 2;
      d += ` C ${cx} ${y(prev.price)}, ${cx} ${y(cur.price)}, ${x1} ${y(cur.price)}`;
    }

    const last = pts[pts.length - 1];
    const area = `${d} L ${x(pts.length - 1)} ${H} L ${x(0)} ${H} Z`;

    return {
      linePath: d,
      areaPath: area,
      glow: last ? { cx: x(pts.length - 1), cy: y(last.price) } : null,
      marker:
        markerIndex != null && series[markerIndex]
          ? { cx: x(markerIndex), cy: y(series[markerIndex]!.price) }
          : null,
    };
  }, [series, visibleCount, markerIndex, H]);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      style={{ height: H }}
      role="img"
      aria-label="Animated horizon line of simulated prices with GARCH volatility clustering"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="tremor-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.30" />
          <stop offset="55%" stopColor="var(--accent)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tremor-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--calm)" />
          <stop offset="100%" stopColor="var(--primary)" />
        </linearGradient>
      </defs>

      <path d={areaPath} fill="url(#tremor-fill)" />
      <path
        d={linePath}
        fill="none"
        stroke="url(#tremor-stroke)"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {marker && (
        <g>
          <line
            x1={marker.cx}
            y1={0}
            x2={marker.cx}
            y2={H}
            stroke="var(--accent)"
            strokeWidth={1}
            strokeDasharray="4 6"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={marker.cx} cy={marker.cy} r={5} fill="var(--storm)" />
        </g>
      )}

      {glow && <circle cx={glow.cx} cy={glow.cy} r={4} fill="var(--primary)" />}
    </svg>
  );
}