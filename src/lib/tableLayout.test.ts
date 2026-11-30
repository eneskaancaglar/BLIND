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
