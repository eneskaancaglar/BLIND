/**
 * Full-viewport menu backdrop: blood vessels creep in from every edge and
 * converge on the watching eye at the top of the screen, pulsing slowly.
 * Deterministic (seeded), so server and client render identical markup.
 */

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

type Vein = { d: string; w: number; depth: number };

const W = 1000;
const H = 1400;
const EYE = { x: 500, y: 150 };

function buildVeins(): Vein[] {
  const rand = mulberry32(666);
  const veins: Vein[] = [];
  const r2 = (v: number) => Math.round(v * 10) / 10;

  const grow = (x: number, y: number, angle: number, width: number, length: number, depth: number) => {
    let px = x;
    let py = y;
    let a = angle;
    let d = `M${r2(px)} ${r2(py)}`;
    const steps = Math.floor(length / 14);
    for (let i = 0; i < steps; i += 1) {
      const toEye = Math.atan2(EYE.y - py, EYE.x - px);
      a = a * 0.86 + toEye * 0.14 + (rand() - 0.5) * 0.5;
      const nx = px + Math.cos(a) * 14;
      const ny = py + Math.sin(a) * 14;
      d += `Q${r2(px + Math.cos(a + 0.6) * 6)} ${r2(py + Math.sin(a + 0.6) * 6)} ${r2(nx)} ${r2(ny)}`;
      px = nx;
      py = ny;
      if (Math.hypot(EYE.x - px, EYE.y - py) < 120) break;
      if (depth < 2 && rand() < 0.07) {
        grow(px, py, a + (rand() < 0.5 ? -1 : 1) * (0.6 + rand() * 0.7), width * 0.55, length * 0.45, depth + 1);
      }
    }
    veins.push({ d, w: width, depth });
  };

  const starts = 26;
  for (let i = 0; i < starts; i += 1) {
    const side = i % 4;
    const t = rand();
    const [x, y] =
      side === 0 ? [t * W, H + 10] : side === 1 ? [-10, 300 + t * (H - 300)] : side === 2 ? [W + 10, 300 + t * (H - 300)] : [t * W, -10];
    const angle = Math.atan2(EYE.y - y, EYE.x - x);
    grow(x, y, angle, 3 + rand() * 4, 500 + rand() * 900, 0);
  }
  return veins;
}

const VEINS = buildVeins();

export function VeinBackdrop() {
  return (
    <div className="vein-backdrop" aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice">
        <defs>
          <radialGradient id="vb-heart" cx="50%" cy="11%" r="70%">
            <stop offset="0%" stopColor="#3a060c" />
            <stop offset="30%" stopColor="#1a0306" />
            <stop offset="70%" stopColor="#080103" />
            <stop offset="100%" stopColor="#020001" />
          </radialGradient>
          <filter id="vb-glow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <rect width={W} height={H} fill="url(#vb-heart)" />
        <g className="vb-veins vb-veins--glow" filter="url(#vb-glow)">
          {VEINS.filter((v) => v.depth === 0).map((v, i) => (
            <path key={i} d={v.d} strokeWidth={v.w * 2.2} />
          ))}
        </g>
        <g className="vb-veins">
          {VEINS.map((v, i) => (
            <path key={i} d={v.d} strokeWidth={v.w} className={`vb-depth-${v.depth}`} />
          ))}
        </g>
      </svg>
    </div>
  );
}
