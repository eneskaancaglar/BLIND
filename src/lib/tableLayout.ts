/**
 * Responsive table geometry.
 *
 * The table is a racetrack (stadium) — the shape every card-room table uses.
 * Seats are spaced evenly by arc length around it, so any player count from 2
 * to 10 gets a natural seating. The local player always sits bottom-centre and
 * the others follow around the table in seating order, counter-clockwise on
 * screen (bottom → right → top → left), which is the direction turns travel.
 *
 * Everything is expressed in "frame" pixels; the frame is then scaled to fit
 * the screen. Two orientations exist and the one that renders larger wins.
 */

export type TableOrientation = "landscape" | "portrait";

export type Rect = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };

export type SeatGeometry = {
  /** Avatar centre, frame px */
  avatar: Point;
  /** Card fan centre on the felt, frame px */
  cards: Point;
  /** Outward unit normal of the table edge at this seat */
  normal: Point;
  /** Card fan rotation (deg) so the cards lie facing their owner */
  rotate: number;
};

export type TableLayout = {
  orientation: TableOrientation;
  frame: { w: number; h: number };
  /** Outer edge of the padded rail */
  table: Rect;
  railWidth: number;
  woodWidth: number;
  /** Felt rectangle (inside rail + wood) */
  felt: Rect;
  center: Point;
  /** The living eye in the middle of the felt */
  eye: { center: Point; size: number; reach: number };
  /** Current bid / reveal summary */
  bid: Point;
  /** Printed felt logo, if there is room for it */
  logo: Point | null;
  seats: SeatGeometry[];
  /** Local player's hand anchor and max fan width */
  hand: { center: Point; width: number };
  /** Opponent card fan size & width */
  opponentCardSize: "xs" | "sm";
  opponentFanWidth: number;
  /** Radius that an opponent's fan occupies on the felt (any rotation) */
  opponentFanRadius: number;
  /** Rectangle occupied by the local hand */
  handRect: Rect;
  /** Rectangle occupied by the bid box */
  bidRect: Rect;
};

const EYE_MARGIN = 8;

function distToRect(p: Point, rect: Rect): number {
  const dx = Math.max(rect.x - p.x, 0, p.x - (rect.x + rect.w));
  const dy = Math.max(rect.y - p.y, 0, p.y - (rect.y + rect.h));
  return Math.hypot(dx, dy);
}

function rectAround(c: Point, w: number, h: number): Rect {
  return { x: c.x - w / 2, y: c.y - h / 2, w, h };
}

function circleHitsRect(c: Point, radius: number, rect: Rect): boolean {
  return distToRect(c, rect) < radius;
}

type Track = {
  cx: number;
  cy: number;
  /** half length of the straight sections */
  half: number;
  /** radius of the end caps */
  r: number;
  horizontal: boolean;
};

function trackFromRect(rect: Rect): Track {
  const horizontal = rect.w >= rect.h;
  const r = Math.min(rect.w, rect.h) / 2;
  const half = (Math.max(rect.w, rect.h) - 2 * r) / 2;
  return { cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, half, r, horizontal };
}

/**
 * Point on the racetrack at fraction `f` (0 = bottom centre, increasing towards
 * screen-right), pushed outward by `offset` px (negative = inward).
 */
function pointOnTrack(track: Track, f: number, offset: number): { p: Point; n: Point } {
  const r = Math.max(1, track.r + offset);
  const { cx, cy, half } = track;
  const perimeter = 4 * half + 2 * Math.PI * r;
  let s = (((f % 1) + 1) % 1) * perimeter;

  const arc = (ox: number, oy: number, startDeg: number, dir: -1 | 1, length: number) => {
    const theta = ((startDeg + (dir * (length / r) * 180) / Math.PI) * Math.PI) / 180;
    const n = { x: Math.cos(theta), y: Math.sin(theta) };
    return { p: { x: ox + r * n.x, y: oy + r * n.y }, n };
  };

  if (track.horizontal) {
    // 1. bottom straight, centre → right
    if (s <= half) return { p: { x: cx + s, y: cy + r }, n: { x: 0, y: 1 } };
    s -= half;
    // 2. right cap, bottom → top (90° → -90°)
    if (s <= Math.PI * r) return arc(cx + half, cy, 90, -1, s);
    s -= Math.PI * r;
    // 3. top straight, right → left
    if (s <= 2 * half) return { p: { x: cx + half - s, y: cy - r }, n: { x: 0, y: -1 } };
    s -= 2 * half;
    // 4. left cap, top → bottom (-90° → -270°)
    if (s <= Math.PI * r) return arc(cx - half, cy, -90, -1, s);
    s -= Math.PI * r;
    // 5. bottom straight, left → centre
    return { p: { x: cx - half + s, y: cy + r }, n: { x: 0, y: 1 } };
  }

  // vertical track
  // 1. bottom cap quarter, 90° → 0°
  if (s <= (Math.PI * r) / 2) return arc(cx, cy + half, 90, -1, s);
  s -= (Math.PI * r) / 2;
  // 2. right straight, going up
  if (s <= 2 * half) return { p: { x: cx + r, y: cy + half - s }, n: { x: 1, y: 0 } };
  s -= 2 * half;
  // 3. top cap, 0° → -180°
  if (s <= Math.PI * r) return arc(cx, cy - half, 0, -1, s);
  s -= Math.PI * r;
  // 4. left straight, going down
  if (s <= 2 * half) return { p: { x: cx - r, y: cy - half + s }, n: { x: -1, y: 0 } };
  s -= 2 * half;
  // 5. bottom cap last quarter, 180° → 90°
  return arc(cx, cy + half, 180, -1, s);
}

const PRESETS: Record<TableOrientation, { frame: { w: number; h: number }; table: Rect }> = {
  landscape: { frame: { w: 860, h: 540 }, table: { x: 80, y: 64, w: 700, h: 392 } },
  portrait: { frame: { w: 440, h: 680 }, table: { x: 50, y: 66, w: 340, h: 530 } },
};

export function computeTableLayout(orientation: TableOrientation, seatCount: number): TableLayout {
  const preset = PRESETS[orientation];
  const table = preset.table;
  const minor = Math.min(table.w, table.h);
  const railWidth = Math.round(minor * 0.075);
  const woodWidth = Math.max(6, Math.round(minor * 0.022));
  const inset = railWidth + woodWidth;
  const felt = { x: table.x + inset, y: table.y + inset, w: table.w - 2 * inset, h: table.h - 2 * inset };
  const track = trackFromRect(table);
  // phones (portrait) switch to smaller fans sooner — the felt is narrow
  const crowded = seatCount >= (orientation === "landscape" ? 7 : 5);

  const landscape = orientation === "landscape";
  const opponentCardSize: TableLayout["opponentCardSize"] = crowded ? "xs" : "sm";
  const cardHeight = crowded ? 54 : 75;
  const opponentFanWidth = crowded ? 74 : 90;
  const opponentFanRadius = Math.max(opponentFanWidth, cardHeight + 12) / 2;
  const cardInward = inset + opponentFanRadius + 4;

  const seats: SeatGeometry[] = Array.from({ length: Math.max(1, seatCount) }, (_, k) => {
    const f = k / Math.max(1, seatCount);
    const avatar = pointOnTrack(track, f, 6);
    const cards = pointOnTrack(track, f, -cardInward);
    // the fan's bottom edge points at its owner: rotate "down" onto the outward normal
    const rotate = (Math.atan2(-avatar.n.x, avatar.n.y) * 180) / Math.PI;
    return { avatar: avatar.p, cards: cards.p, normal: avatar.n, rotate: Math.round(rotate * 10) / 10 };
  });

  const handLift = landscape ? inset + 46 : inset + 56;
  const hand = {
    center: { x: track.cx, y: table.y + table.h - handLift },
    width: landscape ? 300 : crowded ? 200 : 240,
  };
  const handRect = rectAround(hand.center, hand.width, 100);
  const center = { x: track.cx, y: track.cy - (landscape ? 10 : 18) };

  // ---- eye + bid box, placed together:
  // the eye takes the largest radius for which the bid / reveal box still has a
  // spot clear of every fan, the hand and the felt edge.
  const opponentCards = seats.slice(1).map((seat) => seat.cards);
  const maxR = landscape ? 62 : 58;
  const minR = 34;
  // a narrow central corridor on crowded phone tables gets a narrower box
  const bidW = !landscape && crowded ? 100 : 132;
  const bidH = !landscape && crowded ? 64 : 70;
  const gap = 14;
  const preferredY = landscape ? center.y : center.y - 46;

  const clearanceAt = (c: Point) => {
    let clear = Math.min(
      c.y - felt.y - EYE_MARGIN,
      felt.y + felt.h - c.y - EYE_MARGIN,
      distToRect(c, handRect) - EYE_MARGIN
    );
    for (const card of opponentCards) {
      clear = Math.min(clear, Math.hypot(card.x - c.x, card.y - c.y) - opponentFanRadius - EYE_MARGIN);
    }
    return clear;
  };

  const boxFits = (c: Point, w: number, h: number, eyeC: Point, eyeRadius: number) => {
    const rect = rectAround(c, w, h);
    if (rect.x < felt.x + 8 || rect.x + rect.w > felt.x + felt.w - 8) return false;
    if (rect.y < felt.y + 6 || rect.y + rect.h > felt.y + felt.h - 6) return false;
    if (rect.y + rect.h > handRect.y && rect.y < handRect.y + handRect.h &&
        rect.x + rect.w > handRect.x && rect.x < handRect.x + handRect.w) return false;
    if (distToRect(eyeC, rect) < eyeRadius + gap) return false;
    return opponentCards.every((card) => !circleHitsRect(card, opponentFanRadius + 4, rect));
  };

  const preferredDeg = landscape ? 0 : 90;
  const angleOrder = [0];
  for (let k = 10; k <= 180; k += 10) angleOrder.push(k, -k);

  const findBid = (eyeC: Point, eyeRadius: number): Point | null => {
    for (let dist = eyeRadius + gap + bidH / 2; dist <= eyeRadius + gap + bidW / 2 + 220; dist += 6) {
      for (const offset of angleOrder) {
        const a = ((preferredDeg + offset) * Math.PI) / 180;
        const c = { x: eyeC.x + Math.cos(a) * dist, y: eyeC.y + Math.sin(a) * dist };
        if (boxFits(c, bidW, bidH, eyeC, eyeRadius)) return c;
      }
    }
    return null;
  };

  // candidate eye centres along the centre line, nearest the preferred spot first
  const ys: number[] = [];
  for (let y = felt.y + minR; y <= felt.y + felt.h - minR; y += 2) ys.push(y);
  ys.sort((a, b) => Math.abs(a - preferredY) - Math.abs(b - preferredY));

  let eyeCenter: Point = { x: center.x, y: preferredY };
  let eyeR = minR;
  let bid: Point | null = null;
  outer: for (let radius = maxR; radius >= minR; radius -= 2) {
    for (const y of ys) {
      const c = { x: center.x, y };
      if (clearanceAt(c) < radius) continue;
      const spot = findBid(c, radius);
      if (spot) {
        eyeCenter = c;
        eyeR = radius;
        bid = spot;
        break outer;
      }
    }
  }
  if (!bid) {
    // nothing fits cleanly: keep the eye small at the centre, bid to its side
    bid = landscape
      ? { x: eyeCenter.x + eyeR + gap + bidW / 2, y: eyeCenter.y }
      : { x: eyeCenter.x, y: eyeCenter.y + eyeR + gap + bidH / 2 };
  }
  bid = { x: Math.round(bid.x), y: Math.round(bid.y) };
  const eye = { center: eyeCenter, size: eyeR * 2, reach: landscape ? 300 : 250 };
  const fits = (c: Point, w: number, h: number) => boxFits(c, w, h, eyeCenter, eyeR);

  const bidRect = rectAround(bid, bidW, bidH);

  // ---- printed logo opposite the bid box, only where it is free
  let logo: Point | null = null;
  if (landscape) {
    const mirror = { x: 2 * eyeCenter.x - bid.x, y: bid.y + 8 };
    if (fits(mirror, 150, 30)) logo = mirror;
  }

  return {
    orientation,
    frame: preset.frame,
    table,
    railWidth,
    woodWidth,
    felt,
    center,
    eye,
    bid,
    logo,
    seats,
    hand,
    opponentCardSize,
    opponentFanWidth,
    opponentFanRadius,
    handRect,
    bidRect,
  };
}

/** Pick the orientation that renders the table largest in the given stage. */
export function fitTable(
  stage: { w: number; h: number },
  seatCount: number
): { layout: TableLayout; scale: number } {
  let best: { layout: TableLayout; scale: number } | null = null;
  for (const orientation of ["landscape", "portrait"] as const) {
    const layout = computeTableLayout(orientation, seatCount);
    const scale = Math.min(stage.w / layout.frame.w, stage.h / layout.frame.h);
    if (!best || scale > best.scale + 0.02) best = { layout, scale };
  }
  return { layout: best!.layout, scale: Math.min(best!.scale, 2.2) };
}

/**
 * Arrange players physically around the table: seating follows join order,
 * rotated so the viewer is seat 0. Turn order runs the opposite way through
 * join order (see buildTurnOrder), so on screen turns travel counter-clockwise
 * from the viewer to the player on their right.
 */
export function seatPlayers<T extends { id: string; joinedAt: number }>(
  players: T[],
  viewerId: string
): T[] {
  const ordered = [...players].sort((a, b) => a.joinedAt - b.joinedAt);
  const me = ordered.findIndex((p) => p.id === viewerId);
  if (me === -1) return ordered;
  const seated: T[] = [];
  for (let k = 0; k < ordered.length; k += 1) {
    seated.push(ordered[(me - k + ordered.length) % ordered.length]);
  }
  return seated;
}

export function toPercent(point: Point, frame: { w: number; h: number }): Point {
  // rounded so server- and client-rendered styles serialise identically
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return { x: round((point.x / frame.w) * 100), y: round((point.y / frame.h) * 100) };
}
