"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { FeltWrinkles, type GazeSample } from "./FeltWrinkles";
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
  lidStyle?: "flesh" | "felt";
  /** the eye lies under the table cloth, which creases as it moves */
  cloth?: boolean;
};

/** The 3D blood eye, falling back to the flat sigil when WebGL is unavailable. */
export function LivingEye({ size, gaze, mood, renderScale, className = "", lidStyle, cloth = false }: LivingEyeProps) {
  const [unsupported, setUnsupported] = useState(false);
  const gazeSink = useRef<GazeSample>({ yaw: 0, pitch: 0, blink: 0 });

  return (
    <div className={`living-eye ${className}`} style={{ width: size, height: size }}>
      {cloth ? <FeltWrinkles size={size} sink={gazeSink} /> : <span className="living-eye-socket" aria-hidden />}
      {unsupported ? (
        <OccultEye size={size} mode="watch" tone="blood" />
      ) : (
        <BloodEye
          size={size}
          gaze={gaze}
          mood={mood}
          renderScale={renderScale}
          lidStyle={lidStyle}
          gazeSink={cloth ? gazeSink : undefined}
          onUnsupported={() => setUnsupported(true)}
        />
      )}
    </div>
  );
}
