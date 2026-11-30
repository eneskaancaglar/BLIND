"use client";

/**
 * The table cloth around the embedded eye. The eye lies under the felt, so the
 * cloth bulges over it and creases on whichever side the eye turns toward —
 * stretching smooth on the opposite side — and puckers inward on a blink.
 * Driven every frame from the 3D eye's live gaze (see BloodEye `gazeSink`).
 */

import { useEffect, useRef, type MutableRefObject } from "react";

export type GazeSample = { yaw: number; pitch: number; blink: number };

type FeltWrinklesProps = {
  /** eye diameter in px */
  size: number;
  sink: MutableRefObject<GazeSample>;
};

const FOLDS = 14;

/** A soft cloth fold: wide where it meets the eye, tapering to nothing outward. */
function foldPath(i: number, r0: number, r1: number, w: number) {
  const bend = (i % 2 === 0 ? 1 : -1) * (0.1 + (i % 3) * 0.04);
  const mid = (r0 + r1) / 2;
  const cx = mid * bend;
  return (
    `M${-w} ${-r0}` +
    `Q${cx - w * 0.5} ${-mid} ${r1 * bend * 0.5} ${-r1}` +
    `Q${cx + w * 0.5} ${-mid} ${w} ${-r0}Z`
  );
}

export function FeltWrinkles({ size, sink }: FeltWrinklesProps) {
  const foldRefs = useRef<Array<SVGGElement | null>>([]);
  const bulgeRef = useRef<SVGGElement | null>(null);
  const R = size / 2;
  const box = size * 2.4;

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const tick = () => {
      const { yaw, pitch, blink } = sink.current;
      // screen direction the eye is looking (pitch > 0 looks down)
      const mag = Math.min(1, Math.hypot(yaw, pitch) / 0.55);
      const dir = Math.atan2(pitch, yaw);
      for (let i = 0; i < FOLDS; i += 1) {
        const g = foldRefs.current[i];
        if (!g) continue;
        // fold i points at angle (i/FOLDS)·360° measured from straight up
        const foldDir = (i / FOLDS) * Math.PI * 2 - Math.PI / 2;
        const toward = Math.cos(foldDir - dir);
        const bunch = Math.max(0, toward) * mag; // cloth piles up where the eye turns
        const stretch = Math.max(0, -toward) * mag; // and pulls flat behind it
        const strength = 0.22 + bunch * 0.78 - stretch * 0.2 + blink * 0.35;
        const length = 0.85 + bunch * 0.35 - stretch * 0.25 + blink * 0.1;
        g.style.opacity = String(Math.max(0, Math.min(1, strength)));
        g.setAttribute(
          "transform",
          `rotate(${((i / FOLDS) * 360).toFixed(1)}) scale(1 ${length.toFixed(3)})`
        );
      }
      if (bulgeRef.current) {
        // the mound shifts a touch toward the gaze, like cloth dragged by the eyeball
        const shift = mag * R * 0.06;
        bulgeRef.current.setAttribute(
          "transform",
          `translate(${(Math.cos(dir) * shift).toFixed(2)} ${(Math.sin(dir) * shift).toFixed(2)})`
        );
      }
      if (!reduce) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [sink, R]);

  return (
    <svg
      className="felt-wrinkles"
      width={box}
      height={box}
      viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
      aria-hidden
    >
      <defs>
        <radialGradient id="fw-bulge" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity="0" />
          <stop offset="62%" stopColor="#000" stopOpacity="0" />
          <stop offset="74%" stopColor="#ffb9a8" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fw-light" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd2c0" stopOpacity="0.18" />
          <stop offset="50%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.45" />
        </linearGradient>
        <filter id="fw-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={Math.max(1.2, size / 45)} />
        </filter>
        <filter id="fw-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={size / 14} />
        </filter>
      </defs>

      <g ref={bulgeRef}>
        {/* cloth raised over the eyeball: lit on the lamp side, shaded below */}
        <circle r={R * 1.45} fill="url(#fw-bulge)" />
        <circle r={R * 1.18} fill="url(#fw-light)" filter="url(#fw-blur)" />
        {/* soft contact shadow where the cloth tucks in around the eye */}
        <circle r={R * 0.97} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth={R * 0.1} filter="url(#fw-blur)" />
      </g>

      {Array.from({ length: FOLDS }, (_, i) => (
        <g
          key={i}
          ref={(el) => {
            foldRefs.current[i] = el;
          }}
          style={{ opacity: 0.22 }}
          filter="url(#fw-soft)"
        >
          {/* each crease = a shadowed valley with a lit ridge beside it */}
          <path d={foldPath(i, R * 0.9, R * (1.5 + (i % 4) * 0.1), R * 0.1)} className="fw-valley" />
          <path
            d={foldPath(i, R * 0.9, R * (1.42 + (i % 4) * 0.1), R * 0.06)}
            className="fw-ridge"
            transform={`translate(${R * 0.1} 0)`}
          />
        </g>
      ))}
    </svg>
  );
}
