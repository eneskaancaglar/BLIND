/**
 * Procedural texture for a bloodshot, red-irised eyeball.
 * Painted on an equirectangular canvas that wraps a THREE.SphereGeometry:
 * the front of the eye (+Z) sits at u = 0.25, v = 0.5.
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

export type EyeTextureOptions = {
  width?: number;
  seed?: number;
};

export function paintEyeTexture({ width = 2048, seed = 1337 }: EyeTextureOptions = {}): HTMLCanvasElement {
  const W = width;
  const H = width / 2;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const rand = mulberry32(seed);

  const cx = W * 0.25;
  const cy = H * 0.5;
  const irisR = W * 0.078;

  // ---------- sclera: off-white at the front, raw and red towards the back ----------
  for (const shift of [-W, 0, W]) {
    const g = ctx.createRadialGradient(cx + shift, cy, 0, cx + shift, cy, W * 0.5);
    g.addColorStop(0, "#f3e7d9");
    g.addColorStop(0.16, "#efdccd");
    g.addColorStop(0.3, "#e2b7aa");
    g.addColorStop(0.45, "#b9655f");
    g.addColorStop(0.65, "#6a1219");
    g.addColorStop(1, "#2a0306");
    ctx.fillStyle = g;
    ctx.fillRect(Math.max(0, shift), 0, W, H);
  }
  ctx.fillStyle = "#2a0306";
  ctx.fillRect(W * 0.74, 0, W * 0.02, H); // back seam cover

  // mottled flesh tone
  for (let i = 0; i < 900; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = irisR * 1.4 + rand() * W * 0.32;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.9;
    const s = 6 + rand() * 40;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    const red = rand() < 0.6;
    g.addColorStop(0, red ? "rgba(180,40,45,0.10)" : "rgba(255,235,210,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - s, y - s, s * 2, s * 2);
  }

  // ---------- veins: crawl from the edges towards the iris ----------
  const drawVein = (x: number, y: number, angle: number, width: number, length: number, depth: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    let px = x;
    let py = y;
    let a = angle;
    const steps = Math.max(4, Math.floor(length / 6));
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < steps; i += 1) {
      a += (rand() - 0.5) * 0.55;
      // bias towards the iris
      const toIris = Math.atan2(cy - py, cx - px);
      a = a * 0.9 + toIris * 0.1;
      px += Math.cos(a) * 6;
      py += Math.sin(a) * 6;
      if (Math.hypot(px - cx, py - cy) < irisR * 1.12) break;
      pts.push([px, py]);
    }
    for (let i = 0; i < pts.length; i += 1) {
      const t = i / Math.max(1, pts.length - 1);
      ctx.lineTo(pts[i][0], pts[i][1]);
      if (i % 3 === 2 || i === pts.length - 1) {
        ctx.lineWidth = Math.max(0.6, width * (1 - t * 0.85));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
      }
      if (depth < 3 && rand() < 0.05) {
        drawVein(pts[i][0], pts[i][1], a + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.8), width * 0.6, length * 0.5, depth + 1);
      }
    }
  };

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // soft blurred under-veins, then sharp ones on top
  for (const pass of [0, 1]) {
    ctx.shadowBlur = pass === 0 ? 8 : 1;
    ctx.shadowColor = pass === 0 ? "rgba(140,0,10,0.7)" : "rgba(90,0,5,0.6)";
    ctx.strokeStyle = pass === 0 ? "rgba(150,12,22,0.45)" : "rgba(128,6,16,0.85)";
    const count = pass === 0 ? 46 : 70;
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = W * (0.2 + rand() * 0.2);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.9;
      drawVein(x, y, a + Math.PI, 2 + rand() * (pass === 0 ? 5 : 3), r * (0.6 + rand() * 0.5), 0);
    }
  }
  ctx.shadowBlur = 0;

  // limbal shadow where sclera meets iris
  const limb = ctx.createRadialGradient(cx, cy, irisR * 0.95, cx, cy, irisR * 1.45);
  limb.addColorStop(0, "rgba(40,0,4,0.75)");
  limb.addColorStop(0.35, "rgba(110,20,24,0.25)");
  limb.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = limb;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // ---------- iris ----------
  const iris = ctx.createRadialGradient(cx, cy, 0, cx, cy, irisR);
  iris.addColorStop(0, "#120000");
  iris.addColorStop(0.17, "#2a0200");
  iris.addColorStop(0.2, "#ff9a3c");
  iris.addColorStop(0.32, "#ff3b1f");
  iris.addColorStop(0.55, "#c40d16");
  iris.addColorStop(0.8, "#7a040c");
  iris.addColorStop(0.93, "#3a0006");
  iris.addColorStop(1, "#0d0002");
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.98, 0, Math.PI * 2);
  ctx.clip();

  // radial fibres
  for (let i = 0; i < 900; i += 1) {
    const a = rand() * Math.PI * 2;
    const r0 = irisR * (0.2 + rand() * 0.12);
    const r1 = irisR * (0.6 + rand() * 0.4);
    const wob = (rand() - 0.5) * 0.08;
    const light = rand() < 0.5;
    ctx.strokeStyle = light
      ? `rgba(255,${120 + Math.floor(rand() * 80)},${60 + Math.floor(rand() * 40)},${0.08 + rand() * 0.18})`
      : `rgba(${30 + Math.floor(rand() * 40)},0,0,${0.15 + rand() * 0.3})`;
    ctx.lineWidth = 0.6 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + wob) * (r0 + r1) * 0.5,
      cy + Math.sin(a + wob) * (r0 + r1) * 0.5,
      cx + Math.cos(a + wob * 0.5) * r1,
      cy + Math.sin(a + wob * 0.5) * r1
    );
    ctx.stroke();
  }

  // crypts — dark pits in the iris
  for (let i = 0; i < 40; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = irisR * (0.38 + rand() * 0.45);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = `rgba(20,0,0,${0.25 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, irisR * (0.05 + rand() * 0.07), irisR * (0.02 + rand() * 0.03), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // jagged collarette ring
  ctx.strokeStyle = "rgba(255,170,90,0.55)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i <= 120; i += 1) {
    const a = (i / 120) * Math.PI * 2;
    const r = irisR * (0.33 + (rand() - 0.5) * 0.05);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // dark limbal ring
  ctx.strokeStyle = "rgba(10,0,2,0.85)";
  ctx.lineWidth = irisR * 0.07;
  ctx.shadowBlur = irisR * 0.08;
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.98, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // pupil base (a separate pupil mesh sits on top and dilates)
  ctx.fillStyle = "#030000";
  ctx.beginPath();
  ctx.arc(cx, cy, irisR * 0.19, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}
