"use client";

/**
 * Layered horror ambience: drifting fog, candle flicker, floating embers,
 * eyes that open in the dark, film grain and a breathing vignette.
 * Purely decorative — pointer-events none, deterministic markup (SSR-safe).
 */

type HorrorAtmosphereProps = {
  variant?: "home" | "game";
  /** Raises tension: faster pulse, red tint (e.g. your turn / reveal). */
  intensity?: "calm" | "tense" | "dread";
};

const EMBERS = [
  { x: 8, d: 0, t: 14, s: 2 },
  { x: 17, d: 5, t: 18, s: 3 },
  { x: 26, d: 2, t: 16, s: 2 },
  { x: 38, d: 9, t: 21, s: 2 },
  { x: 47, d: 3, t: 15, s: 3 },
  { x: 58, d: 7, t: 19, s: 2 },
  { x: 66, d: 1, t: 17, s: 2 },
  { x: 74, d: 11, t: 22, s: 3 },
  { x: 83, d: 4, t: 16, s: 2 },
  { x: 92, d: 8, t: 20, s: 2 },
  { x: 33, d: 13, t: 18, s: 1 },
  { x: 71, d: 15, t: 15, s: 1 },
];

const EYES = [
  { x: 7, y: 22, size: 1, delay: 3, dur: 17 },
  { x: 88, y: 34, size: 0.8, delay: 9, dur: 21 },
  { x: 12, y: 71, size: 0.7, delay: 14, dur: 19 },
  { x: 91, y: 78, size: 0.9, delay: 6, dur: 23 },
];

export function HorrorAtmosphere({ variant = "game", intensity = "calm" }: HorrorAtmosphereProps) {
  return (
    <div
      className={`horror-atmos horror-atmos--${variant} horror-atmos--${intensity}`}
      aria-hidden
    >
      <div className="horror-candle-light" />
      <div className="horror-fog horror-fog--a" />
      <div className="horror-fog horror-fog--b" />

      <div className="horror-eyes">
        {EYES.map((eye, i) => (
          <span
            key={i}
            className="horror-eye-pair"
            style={{
              left: `${eye.x}%`,
              top: `${eye.y}%`,
              ["--eye-scale" as string]: eye.size,
              animationDelay: `${eye.delay}s`,
              animationDuration: `${eye.dur}s`,
            }}
          >
            <i />
            <i />
          </span>
        ))}
      </div>

      <div className="horror-embers">
        {EMBERS.map((e, i) => (
          <span
            key={i}
            className="horror-ember"
            style={{
              left: `${e.x}%`,
              width: `${e.s}px`,
              height: `${e.s}px`,
              animationDelay: `${e.d}s`,
              animationDuration: `${e.t}s`,
            }}
          />
        ))}
      </div>

      <div className="horror-flash" />
      <div className="horror-vignette" />
      <div className="horror-grain" />
    </div>
  );
}
