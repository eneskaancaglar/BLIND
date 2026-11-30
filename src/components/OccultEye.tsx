"use client";

import { useEffect, useId, useRef } from "react";

/** Slightly irregular pupil outline — real pupils are never perfect circles. */
const PUPIL_PATH = (() => {
  const N = 36;
  let d = "";
  for (let i = 0; i <= N; i += 1) {
    const a = (i / N) * Math.PI * 2;
    const r = 5.1 + 0.18 * Math.sin(a * 3 + 0.4) + 0.12 * Math.sin(a * 7 + 1.1);
    d += `${i === 0 ? "M" : "L"}${(60 + Math.cos(a) * r).toFixed(2)} ${(60 + Math.sin(a) * r).toFixed(2)}`;
  }
  return d + "Z";
})();

/** Radial iris fibres between the pupil and the limbal ring (deterministic). */
const IRIS_FIBRES = Array.from({ length: 44 }, (_, i) => {
  const a = (i / 44) * Math.PI * 2;
  const wobble = Math.sin(i * 2.3) * 0.06;
  const r0 = 5.6 + (i % 3) * 0.4;
  const r1 = 12.5 + (i % 4) * 0.8;
  const p = (r: number, da = 0) => `${(60 + Math.cos(a + da) * r).toFixed(2)} ${(60 + Math.sin(a + da) * r).toFixed(2)}`;
  return { d: `M${p(r0)}Q${p((r0 + r1) / 2, wobble)} ${p(r1, wobble * 0.5)}`, light: i % 2 === 0 };
});

type OccultEyeProps = {
  size?: number;
  /**
   * "watch" blinks and glances around, "follow" blinks and tracks the mouse/finger,
   * "open" plays a one-shot opening, "static" stays open.
   */
  mode?: "watch" | "follow" | "target" | "open" | "static";
  /** Outer ring of moon phases & runes. */
  ring?: boolean;
  tone?: "brass" | "blood";
  className?: string;
  /** "target" mode: where to look, as a direction with strength (each axis -1…1) */
  lookAt?: { x: number; y: number };
  /** "crescent": the card-back sigil; "real": a fibred iris with a round pupil */
  iris?: "crescent" | "real";
};

/** The BLIND sigil — an almond eye with a crescent pupil, echoing the card back. */
export function OccultEye({
  size = 96,
  mode = "watch",
  ring = true,
  tone = "brass",
  className = "",
  lookAt,
  iris = "crescent",
}: OccultEyeProps) {
  const uid = useId().replace(/:/g, "");
  const targetStyle =
    mode === "target" && lookAt
      ? {
          transform: `translate(${(Math.max(-1, Math.min(1, lookAt.x)) * 13).toFixed(2)}px, ${(Math.max(-1, Math.min(1, lookAt.y)) * 6).toFixed(2)}px)`,
        }
      : undefined;
  const svgRef = useRef<SVGSVGElement>(null);
  const gazeRef = useRef<SVGGElement>(null);

  // follow mode: the iris slides toward the pointer inside the almond
  useEffect(() => {
    if (mode !== "follow") return;
    const svg = svgRef.current;
    const gaze = gazeRef.current;
    if (!svg || !gaze) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let raf = 0;

    const onPointer = (e: PointerEvent) => {
      const rect = svg.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, dist / 260);
      // ellipse of travel: wider than tall, like a real eye
      target.x = (dx / dist) * reach * 13;
      target.y = (dy / dist) * reach * 6;
    };

    const tick = () => {
      current.x += (target.x - current.x) * 0.18;
      current.y += (target.y - current.y) * 0.18;
      gaze.setAttribute("transform", `translate(${current.x.toFixed(2)} ${current.y.toFixed(2)})`);
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [mode]);

  return (
    <svg
      ref={svgRef}
      className={`occult-eye occult-eye--${mode} occult-eye--${tone} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden
    >
      {ring ? (
        <g className="occult-eye-ring">
          <circle cx="60" cy="60" r="56" fill="none" strokeWidth="0.8" />
          <circle cx="60" cy="60" r="50" fill="none" strokeWidth="0.5" strokeDasharray="1.5 4" />
          {/* moon phases at the cardinal points */}
          <g className="occult-eye-moons">
            <circle cx="60" cy="7" r="3.2" />
            <path d="M113 56.8a3.2 3.2 0 1 0 0 6.4a4.2 4.2 0 0 1 0-6.4z" />
            <circle cx="60" cy="113" r="3.2" fill="none" strokeWidth="0.8" />
            <path d="M7 56.8a3.2 3.2 0 1 1 0 6.4a4.2 4.2 0 0 0 0-6.4z" />
          </g>
          {/* diamonds on the diagonals */}
          <g className="occult-eye-diamonds">
            <path d="M97 21l2 2.5-2 2.5-2-2.5z" />
            <path d="M23 21l2 2.5-2 2.5-2-2.5z" />
            <path d="M97 94l2 2.5-2 2.5-2-2.5z" />
            <path d="M23 94l2 2.5-2 2.5-2-2.5z" />
          </g>
        </g>
      ) : null}

      {/* rays / veins */}
      <g className="occult-eye-rays" strokeWidth="0.9" fill="none">
        <path d="M60 30V20M60 90v10M34 38l-6-7M86 38l6-7M34 82l-6 7M86 82l6 7" />
      </g>

      <g className="occult-eye-lid">
        <path
          className="occult-eye-white"
          d="M18 60C30 40 46 32 60 32s30 8 42 28C90 80 74 88 60 88S30 80 18 60z"
        />
        <g ref={gazeRef} className="occult-eye-gaze" style={targetStyle}>
        {iris === "real" ? (
          <>
            <defs>
              <radialGradient id={`${uid}-iris`} cx="60" cy="60" r="16" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#5a6aa8" />
                <stop offset="32%" stopColor="#323d72" />
                <stop offset="62%" stopColor="#1d2448" />
                <stop offset="88%" stopColor="#10142a" />
                <stop offset="100%" stopColor="#05060c" />
              </radialGradient>
              <radialGradient id={`${uid}-pupil`} cx="60" cy="60" r="5.6" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#000" />
                <stop offset="62%" stopColor="#010103" />
                <stop offset="86%" stopColor="#05070f" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#141a33" stopOpacity="0" />
              </radialGradient>
              <filter id={`${uid}-soft`} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="0.28" />
              </filter>
            </defs>
            <circle className="occult-eye-iris occult-eye-iris--real" cx="60" cy="60" r="16" style={{ fill: `url(#${uid}-iris)` }} />
            <g className="occult-eye-fibres">
              {IRIS_FIBRES.map((f, i) => (
                <path key={i} d={f.d} className={f.light ? "fibre fibre--light" : "fibre fibre--dark"} />
              ))}
            </g>
            {/* collarette around the pupil and the dark limbal ring */}
            <circle cx="60" cy="60" r="7.6" className="occult-eye-collarette" />
            <circle cx="60" cy="60" r="15.4" className="occult-eye-limbus" />
            {/* pupil: irregular soft edge, depth falling to pure black, slow breathing */}
            <g className="occult-eye-pupil-real">
              <path d={PUPIL_PATH} style={{ fill: `url(#${uid}-pupil)` }} filter={`url(#${uid}-soft)`} transform="translate(60 60) scale(1.12) translate(-60 -60)" />
              <path d={PUPIL_PATH} fill="#000" transform="translate(60 60) scale(0.86) translate(-60 -60)" />
              <path d={PUPIL_PATH} className="occult-eye-pupil-rim" />
            </g>
            <circle className="occult-eye-glint" cx="55.5" cy="55" r="1.9" />
            <circle className="occult-eye-glint occult-eye-glint--small" cx="64" cy="64.5" r="0.8" />
          </>
        ) : (
          <>
            <circle className="occult-eye-iris" cx="60" cy="60" r="16" />
            {/* crescent pupil like the card back */}
            <path
              className="occult-eye-crescent"
              d="M60 46a14 14 0 1 0 0 28a11 11 0 1 1 0-28z"
              transform="rotate(-90 60 60)"
            />
            <circle className="occult-eye-pupil" cx="60" cy="60" r="5.5" />
            <circle className="occult-eye-glint" cx="55" cy="55" r="1.6" />
          </>
        )}
        </g>
        <path
          className="occult-eye-outline"
          d="M18 60C30 40 46 32 60 32s30 8 42 28C90 80 74 88 60 88S30 80 18 60z"
          fill="none"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}
