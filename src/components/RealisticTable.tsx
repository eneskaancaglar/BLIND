import type { TableLayout } from "@/lib/tableLayout";

type RealisticTableProps = {
  layout: TableLayout;
};

/** Rounded-rect path with a stadium radius, optionally inset. */
function stadium(x: number, y: number, w: number, h: number) {
  const r = Math.min(w, h) / 2;
  return { x, y, width: w, height: h, rx: r, ry: r };
}

function ringPath(
  outer: { x: number; y: number; w: number; h: number },
  inset: number
): string {
  const path = (x: number, y: number, w: number, h: number) => {
    const r = Math.min(w, h) / 2;
    if (w >= h) {
      return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    }
    return `M${x} ${y + r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x} ${y + h - r}Z`;
  };
  return (
    path(outer.x, outer.y, outer.w, outer.h) +
    path(outer.x + inset, outer.y + inset, outer.w - 2 * inset, outer.h - 2 * inset)
  );
}

/**
 * A photographic-style card table drawn entirely in SVG:
 * padded & stitched black leather armrest, lacquered walnut racetrack with a
 * brass fillet, and an oxblood felt with real fabric texture, an overhead
 * lamp pool, the rail's shadow and a printed playing line + logo.
 */
export function RealisticTable({ layout }: RealisticTableProps) {
  const { frame, table: t, railWidth: rw, woodWidth: ww, felt: f } = layout;
  const id = layout.orientation; // unique ids per orientation
  const railMid = rw / 2;
  const lineInset = Math.min(f.w, f.h) * 0.16;

  return (
    <svg
      className="realistic-table"
      viewBox={`0 0 ${frame.w} ${frame.h}`}
      width={frame.w}
      height={frame.h}
      aria-hidden
    >
      <defs>
        {/* --- leather --- */}
        <linearGradient id={`${id}-leather`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d1815" />
          <stop offset="50%" stopColor="#0f0c0a" />
          <stop offset="100%" stopColor="#050404" />
        </linearGradient>
        <linearGradient id={`${id}-tube-hi`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe2c0" stopOpacity="0.2" />
          <stop offset="35%" stopColor="#ffe2c0" stopOpacity="0.07" />
          <stop offset="70%" stopColor="#fff" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-leather-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="3" result="noise" />
          <feDiffuseLighting in="noise" surfaceScale="1.6" lightingColor="#ffffff" result="lit">
            <feDistantLight azimuth="250" elevation="58" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>

        {/* --- walnut --- */}
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6b4426" />
          <stop offset="45%" stopColor="#4a2c17" />
          <stop offset="100%" stopColor="#24140a" />
        </linearGradient>
        <filter id={`${id}-wood-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.32" numOctaves="3" seed="11" result="g" />
          <feColorMatrix
            in="g"
            type="matrix"
            values="0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0 0.02  0 0 0 0.55 0"
            result="grain"
          />
          <feComposite in="grain" in2="SourceGraphic" operator="in" result="grainIn" />
          <feBlend in="SourceGraphic" in2="grainIn" mode="multiply" />
        </filter>

        {/* --- felt --- */}
        <radialGradient id={`${id}-felt`} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#7d1a22" />
          <stop offset="40%" stopColor="#5e1018" />
          <stop offset="78%" stopColor="#3a0a10" />
          <stop offset="100%" stopColor="#21050a" />
        </radialGradient>
        <filter id={`${id}-felt-weave`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="4" seed="21" result="n" />
          <feDiffuseLighting in="n" surfaceScale="0.55" lightingColor="#ffffff" result="lit">
            <feDistantLight azimuth="235" elevation="62" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="lit" operator="arithmetic" k1="1.12" k2="0" k3="0" k4="0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id={`${id}-lamp`} cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor="#ffd9a8" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#ffb070" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={`${id}-floor`} x="-20%" y="-30%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <clipPath id={`${id}-felt-clip`}>
          <rect {...stadium(f.x, f.y, f.w, f.h)} />
        </clipPath>
      </defs>

      {/* floor shadow */}
      <rect
        {...stadium(t.x + 10, t.y + 26, t.w - 20, t.h - 6)}
        fill="#000"
        opacity="0.85"
        filter={`url(#${id}-floor)`}
      />

      {/* ===== felt ===== */}
      <rect {...stadium(f.x, f.y, f.w, f.h)} fill={`url(#${id}-felt)`} filter={`url(#${id}-felt-weave)`} />
      <g clipPath={`url(#${id}-felt-clip)`}>
        <rect x={f.x} y={f.y} width={f.w} height={f.h} fill={`url(#${id}-lamp)`} />
        {/* printed playing line */}
        <rect
          {...stadium(f.x + lineInset, f.y + lineInset, f.w - 2 * lineInset, f.h - 2 * lineInset)}
          fill="none"
          stroke="#e7c78f"
          strokeOpacity="0.22"
          strokeWidth="1.6"
        />
        <rect
          {...stadium(f.x + lineInset + 5, f.y + lineInset + 5, f.w - 2 * lineInset - 10, f.h - 2 * lineInset - 10)}
          fill="none"
          stroke="#e7c78f"
          strokeOpacity="0.1"
          strokeWidth="1"
        />
        {/* printed logo */}
        {layout.logo ? (
          <text x={layout.logo.x} y={layout.logo.y} textAnchor="middle" className="felt-logo">
            BLIND
          </text>
        ) : null}
        {/* the eye's socket: a dark wet hollow pressed into the cloth */}
        <ellipse
          cx={layout.eye.center.x}
          cy={layout.eye.center.y + 4}
          rx={layout.eye.size * 0.5}
          ry={layout.eye.size * 0.47}
          fill="#0a0103"
          opacity="0.9"
          filter={`url(#${id}-soft)`}
        />
        {/* the rail throws a soft shadow onto the cloth */}
        <rect
          {...stadium(f.x, f.y, f.w, f.h)}
          fill="none"
          stroke="#000"
          strokeOpacity="0.75"
          strokeWidth="22"
          filter={`url(#${id}-soft)`}
        />
      </g>

      {/* ===== walnut racetrack ===== */}
      <path
        d={ringPath({ x: t.x + rw, y: t.y + rw, w: t.w - 2 * rw, h: t.h - 2 * rw }, ww)}
        fillRule="evenodd"
        fill={`url(#${id}-wood)`}
        filter={`url(#${id}-wood-grain)`}
      />
      <rect
        {...stadium(t.x + rw + 1, t.y + rw + 1, t.w - 2 * rw - 2, t.h - 2 * rw - 2)}
        fill="none"
        stroke="#f0c98e"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      {/* brass fillet where wood meets felt */}
      <rect {...stadium(f.x, f.y, f.w, f.h)} fill="none" stroke="#c9a15f" strokeWidth="1.6" strokeOpacity="0.85" />
      <rect
        {...stadium(f.x - 1.5, f.y - 1.5, f.w + 3, f.h + 3)}
        fill="none"
        stroke="#000"
        strokeWidth="1"
        strokeOpacity="0.6"
      />

      {/* ===== padded leather armrest ===== */}
      <path
        d={ringPath(t, rw)}
        fillRule="evenodd"
        fill={`url(#${id}-leather)`}
        filter={`url(#${id}-leather-grain)`}
      />
      {/* tube shading: lit crown, dark seams */}
      <rect
        {...stadium(t.x + railMid, t.y + railMid, t.w - rw, t.h - rw)}
        fill="none"
        stroke={`url(#${id}-tube-hi)`}
        strokeWidth={rw * 0.55}
      />
      <rect
        {...stadium(t.x + rw * 0.36, t.y + rw * 0.36, t.w - rw * 0.72, t.h - rw * 0.72)}
        fill="none"
        stroke="#fff"
        strokeOpacity="0.09"
        strokeWidth="1.2"
      />
      {/* stitching */}
      <rect
        {...stadium(t.x + rw * 0.16, t.y + rw * 0.16, t.w - rw * 0.32, t.h - rw * 0.32)}
        fill="none"
        stroke="#9b7b58"
        strokeOpacity="0.55"
        strokeWidth="0.9"
        strokeDasharray="4 3.5"
      />
      <rect
        {...stadium(t.x + rw * 0.84, t.y + rw * 0.84, t.w - rw * 1.68, t.h - rw * 1.68)}
        fill="none"
        stroke="#9b7b58"
        strokeOpacity="0.45"
        strokeWidth="0.9"
        strokeDasharray="4 3.5"
      />
      {/* outer & inner edges of the padding */}
      <rect {...stadium(t.x, t.y, t.w, t.h)} fill="none" stroke="#000" strokeWidth="2.5" />
      <rect
        {...stadium(t.x + rw, t.y + rw, t.w - 2 * rw, t.h - 2 * rw)}
        fill="none"
        stroke="#000"
        strokeOpacity="0.85"
        strokeWidth="1.5"
      />
    </svg>
  );
}
