/**
 * Veins under the table cloth and the swell of felt the eye pushes through.
 * Nothing sits on top of the table: the veins are cloth-coloured and only
 * show as soft relief lit by the lamp, and the felt itself rises and parts
 * around the eye. Deterministic (seeded) so server and client match.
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
    const start = 104;
    grow(Math.cos(a) * start, Math.sin(a) * start, a, 4.5 + rand() * 3.5, 110 + rand() * 150, 0);
  }
  return roots;
}

const ROOTS = growRoots(4113);

export function EyeRoots({ size }: EyeRootsProps) {
  const R = size / 2;
  const extent = 3.8;
  const box = R * extent * 2;
  const k = R / 100; // unit → px
  // soft, low relief: the veins push the cloth up from below
  const veinRelief = Math.max(1, R * 0.035);
  const moundRelief = Math.max(2, R * 0.16);

  return (
    <svg
      className="eye-roots"
      width={box}
      height={box}
      viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
      aria-hidden
    >
      <defs>
        {/* matte cloth lit from the lamp: diffuse only, a whisper of sheen */}
        <filter id="er-under" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={veinRelief} result="height" />
          <feDiffuseLighting in="height" surfaceScale={veinRelief * 1.4} diffuseConstant="1.05" lightingColor="#ffe6d6" result="diffuse">
            <feDistantLight azimuth="235" elevation="58" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="diffuse" operator="arithmetic" k1="1.15" k2="0" k3="0" k4="0" result="lit" />
          <feGaussianBlur in="SourceAlpha" stdDeviation={veinRelief * 0.9} result="softAlpha" />
          <feComposite in="lit" in2="softAlpha" operator="in" />
        </filter>
        <filter id="er-mound" x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation={moundRelief} result="height" />
          <feDiffuseLighting in="height" surfaceScale={moundRelief * 0.55} diffuseConstant="1.05" lightingColor="#ffe6d6" result="diffuse">
            <feDistantLight azimuth="235" elevation="55" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="diffuse" operator="arithmetic" k1="1.12" k2="0" k3="0" k4="0" result="lit" />
          <feComposite in="lit" in2="SourceGraphic" operator="in" />
        </filter>
        {/* the mound fades into the flat cloth — no edge */}
        <radialGradient id="er-mound-fill" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#5c1219" stopOpacity="1" />
          <stop offset="62%" stopColor="#6c171f" stopOpacity="1" />
          <stop offset="82%" stopColor="#6c171f" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#6c171f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="er-hollow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#060001" />
          <stop offset="80%" stopColor="#14030a" />
          <stop offset="100%" stopColor="#14030a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* veins running under the felt, same cloth colour, only the relief shows */}
      <g filter="url(#er-under)" opacity="0.95">
        <g transform={`scale(${k})`}>
          {ROOTS.map((root, i) => (
            <path key={i} d={root.d} fill={root.depth === 0 ? "#5a1018" : "#61121a"} />
          ))}
        </g>
      </g>

      {/* the cloth swells up and wraps the eye */}
      <g filter="url(#er-mound)">
        <circle r={R * 1.45} fill="url(#er-mound-fill)" />
      </g>

      {/* where the cloth parts, darkness inside */}
      <circle r={R * 0.95} fill="url(#er-hollow)" />
    </svg>
  );
}
