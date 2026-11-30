import { describe, expect, it } from "vitest";
import {
  createDeck,
  dealCards,
  resolveChallenge,
  resolveRoundAfterReveal,
  pickNextRoundStarter,
} from "./gameLogic";
import type { Bid, Player, Room } from "./types";

function player(
  id: string,
  cardCount: number,
  overrides: Partial<Player> = {}
): Player {
  return {
    id,
    name: id,
    isHost: false,
    cards: Array.from({ length: cardCount }, () => ({ rank: "3", suit: "H" })),
    cardCount,
    isBlind: false,
    isEliminated: false,
    joinedAt: id === "a" ? 1 : id === "b" ? 2 : 3,
    ...overrides,
  };
}

function room(overrides: Partial<Room> = {}): Room {
  return {
    code: "TEST",
    hostId: "a",
    status: "playing",
    phase: "revealed",
    currentTurnIndex: 0,
    turnOrder: ["a", "b", "c"],
    currentBid: null,
    roundNumber: 2,
    deck: createDeck(1),
    deckCount: 1,
    blindThreshold: 6,
    blindGetsCards: false,
    blindMode: "ORIGINAL_BLIND",
    winnerId: null,
    winnerName: null,
    lastLoserId: null,
    lastLoserName: null,
    revealResult: null,
    createdAt: 0,
    ...overrides,
  };
}

describe("blind revival round resolution", () => {
  it("keeps third player cardCount unchanged after blind revival", () => {
    const players = [
      player("a", 4),
      player("b", 0, { isBlind: true, cards: [] }),
      player("c", 5),
    ];
    const bid: Bid = { count: 1, rank: "3", playerId: "b", playerName: "b" };
    const reveal = resolveChallenge(players, bid, "a", "a", ["b", "a", "c"], 6);

    expect(reveal.blindRevivalId).toBe("b");
    expect(reveal.loserId).toBe("a");

    const resolved = resolveRoundAfterReveal(players, reveal, room({ deck: [] }));
    const third = resolved.players.find((p) => p.id === "c");

    expect(third?.cardCount).toBe(5);
    expect(third?.isBlind).toBe(false);
  });

  it("two-player revival: opener at threshold goes BLIND, revived player returns, game goes on", () => {
    const players = [
      player("a", 6),
      player("b", 0, { isBlind: true, cards: [] }),
    ];
    const bid: Bid = { count: 1, rank: "3", playerId: "b", playerName: "b" };
    const reveal = resolveChallenge(players, bid, "a", "a", ["b", "a"], 6);

    expect(reveal.blindRevivalId).toBe("b");
    const resolved = resolveRoundAfterReveal(
      players,
      reveal,
      room({ deck: createDeck(1), turnOrder: ["b", "a"] })
    );

    expect(resolved.status).toBe("playing");
    const a = resolved.players.find((p) => p.id === "a");
    const b = resolved.players.find((p) => p.id === "b");
    expect(a?.isBlind).toBe(true);
    expect(a?.isEliminated).toBe(false);
    expect(b?.isBlind).toBe(false);
    expect(b?.cardCount).toBe(6);
    expect(b?.cards).toHaveLength(6);
    // the loser (opener) starts the next round
    expect(resolved.turnOrder[0]).toBe("a");
  });

  it("revival opener below threshold just takes +1", () => {
    const players = [
      player("a", 4),
      player("b", 0, { isBlind: true, cards: [] }),
    ];
    const bid: Bid = { count: 1, rank: "3", playerId: "b", playerName: "b" };
    const reveal = resolveChallenge(players, bid, "a", "a", ["b", "a"], 6);
    const resolved = resolveRoundAfterReveal(players, reveal, room({ turnOrder: ["b", "a"] }));
    const a = resolved.players.find((p) => p.id === "a");
    expect(a?.cardCount).toBe(5);
    expect(a?.isBlind).toBe(false);
  });

  it("when the loser is eliminated, the next active player in seat order starts", () => {
    const players = [
      player("a", 2),
      player("b", 0, { isEliminated: true, cards: [] }),
      player("c", 3),
    ];
    expect(pickNextRoundStarter(["a", "b", "c"], players, "b")).toBe("c");
    expect(pickNextRoundStarter(["c", "b", "a"], players, "b")).toBe("a");
    expect(pickNextRoundStarter(["a", "b", "c"], players, "a")).toBe("a");
  });

  it("preserves cardCount when dealCards cannot draw from an empty deck", () => {
    const players = [player("a", 5), player("b", 4)];
    const { players: dealt } = dealCards([], players, "ORIGINAL_BLIND", 6);

    expect(dealt.find((p) => p.id === "b")?.cardCount).toBe(4);
    expect(dealt.find((p) => p.id === "b")?.cards.length).toBe(0);
  });

  it("keeps third player cardCount in hidden-cards blind revival", () => {
    const players = [
      player("a", 4),
      player("b", 0, { isBlind: true, cards: [] }),
      player("c", 5),
    ];
    const bid: Bid = { count: 1, rank: "3", playerId: "b", playerName: "b" };
    const reveal = resolveChallenge(players, bid, "a", "a", ["b", "a", "c"], 6);
    const resolved = resolveRoundAfterReveal(
      players,
      reveal,
      room({ deck: [], blindMode: "HIDDEN_CARDS_BLIND", blindGetsCards: true })
    );
    const third = resolved.players.find((p) => p.id === "c");

    expect(third?.cardCount).toBe(5);
    expect(third?.cards.length).toBe(5);
  });

  it("refills deck during round resolve so observers keep their cardCount", () => {
    const players = [
      player("a", 4),
      player("b", 0, { isBlind: true, cards: [] }),
      player("c", 5),
    ];
    const bid: Bid = { count: 1, rank: "3", playerId: "b", playerName: "b" };
    const reveal = resolveChallenge(players, bid, "a", "a", ["b", "a", "c"], 6);
    const resolved = resolveRoundAfterReveal(players, reveal, room({ deck: [] }));
    const third = resolved.players.find((p) => p.id === "c");

    expect(third?.cardCount).toBe(5);
    expect(third?.cards.length).toBe(5);
  });
});
