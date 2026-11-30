"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { OccultEye } from "./OccultEye";

const BloodEye = dynamic(() => import("./BloodEye"), { ssr: false, loading: () => null });

type EyeWindowProps = {
  /** max width in px; shrinks to fit narrow screens */
  maxWidth?: number;
};

/**
 * The menu's watcher: a close-up eye peering through an almond of skin out of
 * the dark, following the mouse or finger.
 */
export function EyeWindow({ maxWidth = 340 }: EyeWindowProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setWidth(Math.round(Math.min(maxWidth, el.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [maxWidth]);

  return (
    <div ref={wrapRef} className="eye-window-wrap">
      <div className="eye-window" style={{ width: width || maxWidth, height: (width || maxWidth) / 2 }}>
        <span className="eye-window-glow" aria-hidden />
        <div className="eye-window-view">
          {unsupported ? (
            <OccultEye size={(width || maxWidth) / 2} mode="watch" tone="blood" ring={false} />
          ) : width > 0 ? (
            <BloodEye
              size={width}
              framing="window"
              gaze={{ kind: "pointer" }}
              mood="tense"
              onUnsupported={() => setUnsupported(true)}
            />
          ) : null}
        </div>
        {/* skin creases and lashes around the opening */}
        <svg className="eye-window-skin" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden>
          <path d="M14 46C46 4 154 4 186 46" className="crease crease--deep" />
          <path d="M24 34C60 0 140 0 176 34" className="crease" />
          <path d="M36 24C70 -4 130 -4 164 24" className="crease crease--faint" />
          <path d="M22 62C60 96 140 96 178 62" className="crease" />
          <path d="M36 74C72 102 128 102 164 74" className="crease crease--faint" />
          <g className="lashes">
            {Array.from({ length: 22 }, (_, i) => {
              const t = (i + 1) / 23;
              const x = 22 + t * 156;
              const y = 50 - Math.sin(t * Math.PI) * 34;
              const lean = (t - 0.5) * 18;
              return <path key={i} d={`M${x} ${y}q${lean * 0.4} -6 ${lean} -9`} />;
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
