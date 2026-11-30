"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { EyeGaze, EyeMood } from "./BloodEye";
import { OccultEye } from "./OccultEye";

export type { EyeGaze, EyeMood } from "./BloodEye";

// three.js is heavy: load it only in the browser, in its own chunk.
const BloodEye = dynamic(() => import("./BloodEye"), {
  ssr: false,
  loading: () => null,
});

type LivingEyeProps = {
  size: number;
  gaze: EyeGaze;
  mood?: EyeMood;
  renderScale?: number;
  className?: string;
};

/** The 3D blood eye, falling back to the flat sigil when WebGL is unavailable. */
export function LivingEye({ size, gaze, mood, renderScale, className = "" }: LivingEyeProps) {
  const [unsupported, setUnsupported] = useState(false);

  return (
    <div className={`living-eye ${className}`} style={{ width: size, height: size }}>
      <span className="living-eye-socket" aria-hidden />
      {unsupported ? (
        <OccultEye size={size} mode="watch" tone="blood" />
      ) : (
        <BloodEye
          size={size}
          gaze={gaze}
          mood={mood}
          renderScale={renderScale}
          onUnsupported={() => setUnsupported(true)}
        />
      )}
    </div>
  );
}
