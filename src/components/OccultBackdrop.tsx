/**
 * Full-viewport vector backdrop for home & lobby: an occult chamber drawn in
 * thin brass lines — concentric sigil rings, moon phases, a watching eye and
 * gothic arches. Pure SVG, so it is sharp on every screen.
 */

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const RAYS = Array.from({ length: 24 }, (_, i) => i * 15);

/** Five-pointed star inscribed in the r=250 circle, one point up. */
const PENTAGRAM = (() => {
  const pts = Array.from({ length: 5 }, (_, i) => {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    return [Math.round(250 * Math.cos(a) * 10) / 10, Math.round(250 * Math.sin(a) * 10) / 10];
  });
  const order = [0, 2, 4, 1, 3];
  return order.map((k, i) => `${i === 0 ? "M" : "L"}${pts[k][0]} ${pts[k][1]}`).join("") + "Z";
})();
const MOONS = [
  { x: -180, kind: "new" },
  { x: -120, kind: "wax" },
  { x: -60, kind: "half-r" },
  { x: 0, kind: "full" },
  { x: 60, kind: "half-l" },
  { x: 120, kind: "wane" },
  { x: 180, kind: "new" },
] as const;

function Moon({ x, kind }: { x: number; kind: (typeof MOONS)[number]["kind"] }) {
  const r = 9;
  if (kind === "full") return <circle cx={x} cy={0} r={r} className="ob-fill" />;
  if (kind === "new") return <circle cx={x} cy={0} r={r} className="ob-line" />;
  if (kind === "half-r")
    return (
      <g>
        <circle cx={x} cy={0} r={r} className="ob-line" />
        <path d={`M${x} ${-r}a${r} ${r} 0 0 1 0 ${2 * r}z`} className="ob-fill" />
      </g>
    );
  if (kind === "half-l")
    return (
      <g>
        <circle cx={x} cy={0} r={r} className="ob-line" />
        <path d={`M${x} ${-r}a${r} ${r} 0 0 0 0 ${2 * r}z`} className="ob-fill" />
      </g>
    );
  // crescents
  const dir = kind === "wax" ? 1 : 0;
  return (
    <path
      d={`M${x} ${-r}a${r} ${r} 0 1 ${dir} 0 ${2 * r}a${r * 0.7} ${r} 0 1 ${1 - dir} 0 ${-2 * r}z`}
      className="ob-fill"
    />
  );
}

export function OccultBackdrop() {
  return (
    <div className="occult-backdrop" aria-hidden>
      <svg viewBox="-500 -500 1000 1400" preserveAspectRatio="xMidYMin slice">
        <defs>
          <radialGradient id="ob-glow" cx="50%" cy="30%" r="55%">
            <stop offset="0%" stopColor="#2a1a3a" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#10142a" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#04050a" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x="-500" y="-500" width="1000" height="1400" fill="url(#ob-glow)" />

        {/* gothic arches framing the chamber */}
        <g className="ob-line ob-faint">
          <path d="M-430 900V-80Q-430 -420 0 -470Q430 -420 430 -80V900" />
          <path d="M-400 900V-70Q-400 -390 0 -440Q400 -390 400 -70V900" />
          <path d="M-430 -80H-400M430 -80H400" />
        </g>

        {/* the great sigil */}
        <g transform="translate(0 -40)">
          <g className="ob-spin">
            <circle r="330" className="ob-line ob-faint" />
            <circle r="318" className="ob-line ob-faint" strokeDasharray="2 10" />
            {TICKS.map((deg) => (
              <line
                key={deg}
                y1={-330}
                y2={deg % 30 === 0 ? -306 : -320}
                transform={`rotate(${deg})`}
                className="ob-line ob-faint"
              />
            ))}
          </g>
          {/* pentagram bound in its circle — static */}
          <g>
            <circle r="250" className="ob-line ob-mid" />
            <path d={PENTAGRAM} className="ob-line ob-faint" />
            {[0, 72, 144, 216, 288].map((deg) => (
              <path
                key={deg}
                d="M0 -262l7 10-7 10-7-10z"
                transform={`rotate(${deg})`}
                className="ob-fill ob-mid"
              />
            ))}
          </g>
          <circle r="170" className="ob-line ob-mid" />
          {RAYS.map((deg) => (
            <line
              key={deg}
              y1={-120}
              y2={-165}
              transform={`rotate(${deg})`}
              className="ob-line ob-faint"
            />
          ))}
          {/* the eye */}
          <g>
            <path d="M-110 0C-75 -58 -35 -80 0 -80S75 -58 110 0C75 58 35 80 0 80S-75 58 -110 0Z" className="ob-line ob-strong" />
            <circle r="42" className="ob-line ob-strong" />
            <path d="M0 -36a36 36 0 1 0 0 72a28 28 0 1 1 0-72z" transform="rotate(-90)" className="ob-fill ob-mid" />
            <circle r="9" className="ob-fill ob-strong" />
          </g>
        </g>

        {/* moon phases */}
        <g transform="translate(0 380)">{MOONS.map((m, i) => <Moon key={i} {...m} />)}</g>
        <line x1="-240" y1="380" x2="-205" y2="380" className="ob-line ob-faint" />
        <line x1="205" y1="380" x2="240" y2="380" className="ob-line ob-faint" />

        {/* lower inscription band */}
        <g className="ob-line ob-faint">
          <path d="M-300 470H300M-280 482H280" />
          <path d="M0 455l10 15-10 15-10-15z" className="ob-fill" />
        </g>
      </svg>
    </div>
  );
}
