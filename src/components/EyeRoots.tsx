/**
 * The organic mass the eye grows out of: a swollen, lumpy socket and thick
 * roots that branch into the felt. Everything is lit by the same overhead lamp
 * through SVG lighting filters (diffuse + specular on a blurred alpha height
 * map), so the roots read as round, wet, raised forms — not flat shapes — and
 * they cast a soft shadow and leave a damp stain on the cloth.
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

/** Grow roots in a unit space where the eye radius is 100. */
function growRoots(seed: number): Root[] {
  const rand = mulberry32(seed);
  const roots: Root[] = [];

  const grow = (x: number, y: number, angle: number, width: number, length: number, depth: number) => {
    const left: Array<[number, number]> = [];
    const right: Array<[number, number]> = [];
    const steps = Math.max(5, Math.round(length / 6));
    let px = x;
    let py = y;
    let a = angle;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      // thick, knotted near the socket, thinning to a hair
      const knot = 1 + 0.18 * Math.sin(i * 1.7 + depth);
      const w = (width * Math.pow(1 - t, 1.15) + 0.35) * knot;
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      left.push([px + nx * w, py + ny * w]);
      right.push([px - nx * w, py - ny * w]);
      if (depth < 3 && i > 2 && i < steps - 3 && rand() < 0.1 - depth * 0.02) {
        grow(
          px,
          py,
          a + (rand() < 0.5 ? -1 : 1) * (0.4 + rand() * 0.6),
          w * 0.72,
          length * (1 - t) * (0.5 + rand() * 0.4),
          depth + 1
        );
      }
      a += (rand() - 0.5) * 0.42;
      px += Math.cos(a) * (length / steps);
      py += Math.sin(a) * (length / steps);
    }
    const pts = [...left, ...right.reverse()];
    // smooth outline through midpoints
    let d = "";
    for (let i = 0; i < pts.length; i += 1) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      const mx = (x0 + x1) / 2;
      const my = (y0 + y1) / 2;
      d += i === 0 ? `M${r1(mx)} ${r1(my)}` : `Q${r1(x0)} ${r1(y0)} ${r1(mx)} ${r1(my)}`;
    }
    roots.push({ d: d + "Z", depth });
  };

  const count = 18;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.3;
    const start = 88;
    grow(Math.cos(a) * start, Math.sin(a) * start, a, 9 + rand() * 6, 100 + rand() * 150, 0);
  }
  return roots;
}

/** Swollen, lumpy ring of flesh the eyeball sits in (annulus, unit radius 100). */
function socketPath(): string {
  const outer: string[] = [];
  const inner: string[] = [];
  const N = 72;
  for (let i = 0; i <= N; i += 1) {
    const t = (i / N) * Math.PI * 2;
    const ro = 116 + 6 * Math.sin(t * 5 + 0.7) + 3.5 * Math.sin(t * 11 + 2.1) + 2 * Math.sin(t * 17);
    const ri = 86 + 2 * Math.sin(t * 7 + 1.3);
    outer.push(`${i === 0 ? "M" : "L"}${r1(Math.cos(t) * ro)} ${r1(Math.sin(t) * ro)}`);
    inner.push(`${i === 0 ? "M" : "L"}${r1(Math.cos(-t) * ri)} ${r1(Math.sin(-t) * ri)}`);
  }
  return `${outer.join("")}Z${inner.join("")}Z`;
}

const ROOTS = growRoots(4113);
const SOCKET = socketPath();

export function EyeRoots({ size }: EyeRootsProps) {
  const R = size / 2;
  const extent = 3.7;
  const box = R * extent * 2;
  const k = R / 100; // unit → px
  // lighting is evaluated in px, so scale the height-map softness with the eye
  const relief = Math.max(1.2, R * 0.05);

  return (
    <svg
      className="eye-roots"
      width={box}
      height={box}
      viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
      aria-hidden
    >
      <defs>
        {/* raised, wet organic surface lit by the overhead lamp */}
        <filter id="er-flesh" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={relief} result="height" />
          <feDiffuseLighting in="height" surfaceScale={relief * 1.6} diffuseConstant="1.15" lightingColor="#ffe2cf" result="diffuse">
            <feDistantLight azimuth="235" elevation="52" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="diffuse" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="0" result="shaded" />
          <feSpecularLighting in="height" surfaceScale={relief * 1.6} specularConstant="1.1" specularExponent="26" lightingColor="#ffd8c4" result="spec">
            <feDistantLight azimuth="235" elevation="52" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
          <feComposite in="shaded" in2="SourceAlpha" operator="in" result="body" />
          <feComposite in="specIn" in2="body" operator="arithmetic" k1="0" k2="0.6" k3="1" k4="0" />
        </filter>
        <filter id="er-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={Math.max(1.5, R * 0.07)} />
        </filter>
        <radialGradient id="er-stain" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0a0103" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#1a0306" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#1a0306" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="er-root-fill" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3a0c0e" />
          <stop offset="45%" stopColor="#24080a" />
          <stop offset="100%" stopColor="#140406" />
        </radialGradient>
        <radialGradient id="er-socket-fill" cx="50%" cy="45%" r="55%">
          <stop offset="70%" stopColor="#4a1013" />
          <stop offset="100%" stopColor="#1e0507" />
        </radialGradient>
        <radialGradient id="er-ember" cx="50%" cy="50%" r="50%">
          <stop offset="55%" stopColor="#ff2a20" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ff2a20" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* damp stain soaked into the cloth around the growth */}
      <circle r={R * 2.6} fill="url(#er-stain)" />

      {/* everything casts a soft shadow away from the lamp */}
      <g filter="url(#er-shadow)" opacity="0.8" transform={`translate(${R * 0.09} ${R * 0.14})`}>
        <g transform={`scale(${k})`}>
          {ROOTS.map((root, i) => (
            <path key={i} d={root.d} fill="#000" />
          ))}
          <path d={SOCKET} fill="#000" fillRule="evenodd" />
          <circle r="92" fill="#000" />
        </g>
      </g>

      {/* the roots, lit as round wet forms */}
      <g filter="url(#er-flesh)">
        <g transform={`scale(${k})`}>
          {ROOTS.map((root, i) => (
            <path key={i} d={root.d} fill="url(#er-root-fill)" />
          ))}
        </g>
      </g>

      {/* faint ember glow in the flesh right around the eye */}
      <circle className="eye-roots-ember" r={R * 1.12} fill="url(#er-ember)" />

      {/* swollen socket rim the eyeball sits in */}
      <g filter="url(#er-flesh)">
        <path d={SOCKET} transform={`scale(${k})`} fill="url(#er-socket-fill)" fillRule="evenodd" />
      </g>

      {/* deep hollow behind the eyeball */}
      <circle r={R * 0.9} fill="#050001" />
    </svg>
  );
}
