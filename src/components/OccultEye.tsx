"use client";

type OccultEyeProps = {
  size?: number;
  /** "watch" blinks slowly, "open" plays a one-shot opening, "static" stays open. */
  mode?: "watch" | "open" | "static";
  /** Outer ring of moon phases & runes. */
  ring?: boolean;
  tone?: "brass" | "blood";
  className?: string;
};

/** The BLIND sigil — an almond eye with a crescent pupil, echoing the card back. */
export function OccultEye({
  size = 96,
  mode = "watch",
  ring = true,
  tone = "brass",
  className = "",
}: OccultEyeProps) {
  return (
    <svg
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
        <circle className="occult-eye-iris" cx="60" cy="60" r="16" />
        {/* crescent pupil like the card back */}
        <path
          className="occult-eye-crescent"
          d="M60 46a14 14 0 1 0 0 28a11 11 0 1 1 0-28z"
          transform="rotate(-90 60 60)"
        />
        <circle className="occult-eye-pupil" cx="60" cy="63" r="5.5" />
        <circle className="occult-eye-glint" cx="55" cy="55" r="1.6" />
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
