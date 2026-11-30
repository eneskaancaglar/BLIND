/**
 * Black roots growing out of the eye's socket and spreading through the felt,
 * as if the eye has fused with the table. Each root tapers to a hair, forks a
 * few times and sits *in* the cloth: a blurred shadow beneath, a faint lit edge.
 * Deterministic (seeded) so it renders identically on server and client.
 */

type EyeRootsProps = {
  /** eye diameter in px */
  size: number;
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Root = { d: string; depth: number };

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Grow roots in a unit space where the eye radius is 1. */
function growRoots(seed: number): Root[] {
  const rand = mulberry32(seed);
  const roots: Root[] = [];

  const grow = (x: number, y: number, angle: number, width: number, length: number, depth: number) => {
    const left: Array<[number, number]> = [];
    const right: Array<[number, number]> = [];
    const steps = Math.max(4, Math.round(length / 0.06));
    let px = x;
    let py = y;
    let a = angle;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const w = width * Math.pow(1 - t, 1.3) + 0.004;
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      left.push([px + nx * w, py + ny * w]);
      right.push([px - nx * w, py - ny * w]);
      if (depth < 3 && i > 2 && i < steps - 3 && rand() < 0.09 - depth * 0.02) {
        grow(px, py, a + (rand() < 0.5 ? -1 : 1) * (0.45 + rand() * 0.6), w * 0.75, length * (1 - t) * (0.5 + rand() * 0.4), depth + 1);
      }
      a += (rand() - 0.5) * 0.45;
      px += Math.cos(a) * (length / steps);
      py += Math.sin(a) * (length / steps);
    }
    const pts = [...left, ...right.reverse()];
    const d = pts.map(([px2, py2], i) => `${i === 0 ? "M" : "L"}${r1(px2 * 100)} ${r1(py2 * 100)}`).join("") + "Z";
    roots.push({ d, depth });
  };

  const count = 17;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const start = 0.82;
    grow(Math.cos(a) * start, Math.sin(a) * start, a, 0.075 + rand() * 0.05, 1.0 + rand() * 1.4, 0);
  }
  return roots;
}

const ROOTS = growRoots(4113);

export function EyeRoots({ size }: EyeRootsProps) {
  const R = size / 2;
  const extent = 3.6; // roots reach ~3.4 eye radii out
  const box = R * extent * 2;
  // unit space ×100 → px
  const scale = R / 100;

  return (
    <svg
      className="eye-roots"
      width={box}
      height={box}
      viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
      aria-hidden
    >
      <defs>
        <filter id="er-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={Math.max(1, R * 0.045)} />
        </filter>
        <radialGradient id="er-fill" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#050102" />
          <stop offset="55%" stopColor="#0c0305" />
          <stop offset="100%" stopColor="#1a0709" />
        </radialGradient>
        <radialGradient id="er-socket" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#000" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* dark hollow the eye sits in */}
      <circle r={R * 1.18} fill="url(#er-socket)" />

      <g className="eye-roots-body" transform={`scale(${scale})`}>
        {/* roots press into the cloth: soft shadow first */}
        <g filter="url(#er-shadow)" opacity="0.75" transform="translate(2 3)">
          {ROOTS.map((root, i) => (
            <path key={i} d={root.d} fill="#000" />
          ))}
        </g>
        {ROOTS.map((root, i) => (
          <path
            key={i}
            d={root.d}
            fill="url(#er-fill)"
            className={`eye-root eye-root--${Math.min(root.depth, 2)}`}
          />
        ))}
      </g>
    </svg>
  );
}
