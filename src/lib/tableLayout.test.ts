import { describe, expect, it } from "vitest";
import { computeTableLayout, fitTable, seatPlayers } from "./tableLayout";
import { buildTurnOrder } from "./gameLogic";
import type { Player } from "./types";

function p(id: string, joinedAt: number): Player {
  return {
    id,
    name: id,
    isHost: false,
    cards: [],
    cardCount: 1,
    isBlind: false,
    isEliminated: false,
    joinedAt,
  };
}

describe("table layout", () => {
  for (const orientation of ["landscape", "portrait"] as const) {
    for (let n = 2; n <= 10; n += 1) {
      it(`${orientation}: ${n} seats stay inside the frame and do not overlap`, () => {
        const layout = computeTableLayout(orientation, n);
        const { w, h } = layout.frame;
        for (const seat of layout.seats) {
          expect(seat.avatar.x).toBeGreaterThan(25);
          expect(seat.avatar.x).toBeLessThan(w - 25);
          expect(seat.avatar.y).toBeGreaterThan(25);
          expect(seat.avatar.y).toBeLessThan(h - 25);
        }
        for (let i = 0; i < layout.seats.length; i += 1) {
          for (let j = i + 1; j < layout.seats.length; j += 1) {
            const a = layout.seats[i].avatar;
            const b = layout.seats[j].avatar;
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(70);
          }
        }
        // the eye never touches cards, the hand or the bid box
        const eyeR = layout.eye.size / 2;
        const ec = layout.eye.center;
        for (const seat of layout.seats.slice(1)) {
          const d = Math.hypot(seat.cards.x - ec.x, seat.cards.y - ec.y);
          expect(d).toBeGreaterThanOrEqual(eyeR + layout.opponentFanRadius);
        }
        const distToRect = (rect: { x: number; y: number; w: number; h: number }) =>
          Math.hypot(
            Math.max(rect.x - ec.x, 0, ec.x - (rect.x + rect.w)),
            Math.max(rect.y - ec.y, 0, ec.y - (rect.y + rect.h))
          );
        expect(distToRect(layout.handRect)).toBeGreaterThanOrEqual(eyeR);
        expect(distToRect(layout.bidRect)).toBeGreaterThanOrEqual(eyeR);
        expect(layout.eye.size).toBeGreaterThanOrEqual(68);
        // the bid / reveal box never sits on a fan or the hand
        for (const seat of layout.seats.slice(1)) {
          const r = layout.bidRect;
          const dx = Math.max(r.x - seat.cards.x, 0, seat.cards.x - (r.x + r.w));
          const dy = Math.max(r.y - seat.cards.y, 0, seat.cards.y - (r.y + r.h));
          expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(layout.opponentFanRadius);
        }
        const hr = layout.handRect;
        const b = layout.bidRect;
        const overlapX = Math.min(b.x + b.w, hr.x + hr.w) - Math.max(b.x, hr.x);
        const overlapY = Math.min(b.y + b.h, hr.y + hr.h) - Math.max(b.y, hr.y);
        expect(overlapX <= 0 || overlapY <= 0).toBe(true);
        // viewer is bottom centre
        expect(layout.seats[0].avatar.x).toBeCloseTo(w / 2, 0);
        expect(layout.seats[0].avatar.y).toBeGreaterThan(layout.center.y);
      });
    }
  }

  it("seat 1 (screen-right of the viewer) is the next player in turn order", () => {
    const players = [p("a", 1), p("b", 2), p("c", 3), p("d", 4), p("e", 5)];
    const order = buildTurnOrder(players);
    for (const viewer of players) {
      const seated = seatPlayers(players, viewer.id);
      expect(seated[0].id).toBe(viewer.id);
      const next = order[(order.indexOf(viewer.id) + 1) % order.length];
      expect(seated[1].id).toBe(next);
    }
  });

  it("picks portrait on a phone and landscape on a desktop", () => {
    expect(fitTable({ w: 390, h: 600 }, 6).layout.orientation).toBe("portrait");
    expect(fitTable({ w: 1200, h: 800 }, 6).layout.orientation).toBe("landscape");
  });
});
